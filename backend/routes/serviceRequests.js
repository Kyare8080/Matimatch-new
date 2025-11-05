// routes/serviceRequests.js
const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

/**
 * Apply to a job post (Seeker applies to Provider's listing)
 * POST /api/service-requests/apply
 */
router.post('/apply', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { listing_id, message, proposed_price, proposed_duration, availability_date } = req.body;

    console.log('🎯 Apply request received:', { userId, listing_id, message });

    // Validate required fields
    if (!listing_id) {
      return res.status(400).json({
        success: false,
        message: 'Listing ID is required'
      });
    }

    // Check if listing exists
    const listings = await executeQuery(
      'SELECT listing_id, title, provider_id FROM service_listings WHERE listing_id = ? AND is_active = 1',
      [listing_id]
    );

    if (listings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job post not found or no longer active'
      });
    }

    const listing = listings[0];

    // Prevent applying to own listing
    if (listing.provider_id === userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot apply to your own job post'
      });
    }

    // Check if already applied
    const existing = await executeQuery(
      `SELECT request_id, status FROM service_requests
       WHERE applicant_id = ?
       AND applicant_type = 'seeker'
       AND listing_id = ?
       AND status NOT IN ('rejected', 'withdrawn', 'cancelled')`,
      [userId, listing_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied to this job post',
        existing_application: existing[0]
      });
    }

    // Insert application
    const result = await executeQuery(
      `INSERT INTO service_requests (
        applicant_id,
        applicant_type,
        listing_id,
        message,
        proposed_price,
        proposed_duration,
        availability_date,
        status
      ) VALUES (?, 'seeker', ?, ?, ?, ?, ?, 'pending')`,
      [userId, listing_id, message || null, proposed_price || null, proposed_duration || null, availability_date || null]
    );

    console.log('✅ Application created:', result.insertId);

    res.status(201).json({
      success: true,
      message: `You have successfully applied to "${listing.title}"`,
      data: {
        request_id: result.insertId,
        listing_id,
        job_title: listing.title,
        status: 'pending'
      }
    });

  } catch (error) {
    console.error('❌ Error creating application:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit application',
      error: error.message
    });
  }
});

/**
 * Get all applications for current user (My Requests)
 * GET /api/service-requests/my-requests
 */
router.get('/my-requests', authenticateToken, async (req, res) => {
  // No connection needed

  try {
    const userId = req.user.userId;
    const { status } = req.query;

    console.log('📋 Fetching my requests for user:', userId);

    // Build status filter
    let statusFilter = '';
    let queryParams = [userId];

    if (status && status !== 'all') {
      statusFilter = 'AND sr.status = ?';
      queryParams.push(status);
    }

    // Query for seeker's applications
    const query = `
      SELECT
        sr.request_id,
        sr.status,
        sr.message,
        sr.proposed_price,
        sr.proposed_duration,
        sr.availability_date,
        sr.created_at,
        sr.viewed_at,
        sr.responded_at,
        sr.response_message,

        -- Job Post Details (Provider's listing)
        sl.listing_id,
        sl.title AS job_title,
        sl.description AS job_description,
        sl.base_price,
        sl.service_location,
        sl.images,

        -- Provider Details
        up.user_id AS provider_id,
        up.first_name AS provider_first_name,
        up.last_name AS provider_last_name,
        up.profile_picture AS provider_profile_picture,
        up.city AS provider_city,
        up.barangay AS provider_barangay,

        -- Category Info
        c.category_name,
        sc.subcategory_name

      FROM service_requests sr
      INNER JOIN service_listings sl ON sr.listing_id = sl.listing_id
      INNER JOIN user_profiles up ON sl.provider_id = up.user_id
      INNER JOIN service_subcategories sc ON sl.subcategory_id = sc.subcategory_id
      INNER JOIN service_categories c ON sc.category_id = c.category_id
      WHERE sr.applicant_id = ?
        AND sr.applicant_type = 'seeker'
        ${statusFilter}
      ORDER BY sr.created_at DESC
    `;

    const requests = await executeQuery(query, queryParams);

    // Parse images JSON (already parsed by mysql2, but ensure it's an array)
    const formattedRequests = requests.map(req => {
      console.log('🔍 Raw images data from DB:', req.images, 'Type:', typeof req.images);
      const formatted = {
        ...req,
        images: Array.isArray(req.images) ? req.images : (req.images ? [req.images] : [])
      };
      console.log('🔧 Formatted images:', formatted.images);
      return formatted;
    });

    console.log('✅ Found requests:', formattedRequests.length);

    res.json({
      success: true,
      data: formattedRequests,
      count: formattedRequests.length
    });

  } catch (error) {
    console.error('❌ Error fetching my requests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your requests',
      error: error.message
    });
  } finally {
    // No release needed
  }
});

/**
 * Get application statistics
 * GET /api/service-requests/stats
 */
router.get('/stats', authenticateToken, async (req, res) => {
  // No connection needed

  try {
    const userId = req.user.userId;

    const stats = await executeQuery(
      `SELECT
        status,
        COUNT(*) as count
      FROM service_requests
      WHERE applicant_id = ?
        AND applicant_type = 'seeker'
      GROUP BY status`,
      [userId]
    );

    const formattedStats = {
      total: 0,
      pending: 0,
      viewed: 0,
      accepted: 0,
      rejected: 0,
      cancelled: 0,
      withdrawn: 0,
      completed: 0
    };

    stats.forEach(stat => {
      formattedStats[stat.status] = stat.count;
      formattedStats.total += stat.count;
    });

    res.json({
      success: true,
      data: formattedStats
    });

  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  } finally {
    // No release needed
  }
});

/**
 * Withdraw an application
 * PATCH /api/service-requests/:requestId/withdraw
 */
router.patch('/:requestId/withdraw', authenticateToken, async (req, res) => {
  // No connection needed

  try {
    const userId = req.user.userId;
    const { requestId } = req.params;

    // Verify ownership and status
    const requests = await executeQuery(
      `SELECT request_id, status FROM service_requests
       WHERE request_id = ? AND applicant_id = ?`,
      [requestId, userId]
    );

    if (requests.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (requests[0].status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Can only withdraw pending applications'
      });
    }

    // Delete the application completely
    await executeQuery(
      `DELETE FROM service_requests WHERE request_id = ?`,
      [requestId]
    );

    console.log('✅ Application deleted:', requestId);

    res.json({
      success: true,
      message: 'Application withdrawn successfully'
    });

  } catch (error) {
    console.error('❌ Error withdrawing application:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to withdraw application',
      error: error.message
    });
  } finally {
    // No release needed
  }
});

/**
 * Check if user already applied to a listing
 * GET /api/service-requests/check-applied/:listingId
 */
router.get('/check-applied/:listingId', authenticateToken, async (req, res) => {
  // No connection needed

  try {
    const userId = req.user.userId;
    const { listingId } = req.params;

    const result = await executeQuery(
      `SELECT COUNT(*) as already_applied, MAX(request_id) as request_id
       FROM service_requests
       WHERE applicant_id = ?
         AND applicant_type = 'seeker'
         AND listing_id = ?
         AND status NOT IN ('rejected', 'withdrawn', 'cancelled')`,
      [userId, listingId]
    );

    res.json({
      success: true,
      already_applied: result[0].already_applied > 0,
      request_id: result[0].request_id
    });

  } catch (error) {
    console.error('❌ Error checking application:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check application status',
      error: error.message
    });
  } finally {
    // No release needed
  }
});

module.exports = router;
