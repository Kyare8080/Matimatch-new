const express = require('express');
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// Add job post to favorites
router.post('/favorites', authenticateToken, async (req, res) => {
  try {
    const { listing_id } = req.body;
    const user_id = req.user.userId;

    if (!listing_id) {
      return res.status(400).json({
        success: false,
        message: 'Listing ID is required'
      });
    }

    // Check if service exists and is active in seeker_services table
    const serviceCheck = await executeQuery(
      'SELECT service_id FROM seeker_services WHERE service_id = ? AND is_active = TRUE',
      [listing_id]
    );

    if (serviceCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or not active'
      });
    }

    // Check if already favorited
    const existingFavorite = await executeQuery(
      'SELECT favorite_id FROM user_favorites WHERE user_id = ? AND listing_id = ?',
      [user_id, listing_id]
    );

    if (existingFavorite.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Service is already in favorites'
      });
    }

    // Add to favorites
    const result = await executeQuery(
      'INSERT INTO user_favorites (user_id, listing_id) VALUES (?, ?)',
      [user_id, listing_id]
    );

    res.status(201).json({
      success: true,
      message: 'Added to favorites successfully',
      data: {
        favorite_id: result.insertId,
        user_id,
        listing_id
      }
    });

  } catch (error) {
    console.error('Error adding to favorites:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add to favorites',
      error: error.message
    });
  }
});

// Remove job post from favorites
router.delete('/favorites/:listing_id', authenticateToken, async (req, res) => {
  try {
    const { listing_id } = req.params;
    const user_id = req.user.userId;

    const result = await executeQuery(
      'DELETE FROM user_favorites WHERE user_id = ? AND listing_id = ?',
      [user_id, listing_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Favorite not found'
      });
    }

    res.json({
      success: true,
      message: 'Removed from favorites successfully'
    });

  } catch (error) {
    console.error('Error removing from favorites:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove from favorites',
      error: error.message
    });
  }
});

// Get all user favorites
router.get('/favorites', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.userId;
    const { category, search, page = 1, limit = 20 } = req.query;

    // Get user type to determine which favorites to fetch
    const [userInfo] = await executeQuery(
      'SELECT user_type FROM users WHERE user_id = ?',
      [user_id]
    );

    const userType = userInfo?.user_type;

    let whereConditions = ['uf.user_id = ?'];
    let queryParams = [user_id];

    // Category filter will be added based on user type
    const categoryFilter = (category && category !== 'all') ? category : null;

    // Add search filter (will be added to query based on user type)
    const searchFilter = search;

    const offset = (page - 1) * limit;
    const limitValue = parseInt(limit);
    const offsetValue = parseInt(offset);

    let query, countQuery;

    if (userType === 'service_provider') {
      // Provider favorites - fetch seeker services
      let providerWhereConditions = [...whereConditions];
      let providerQueryParams = [...queryParams];

      // Add category filter for provider
      if (categoryFilter) {
        providerWhereConditions.push('sc.category_name = ?');
        providerQueryParams.push(categoryFilter);
      }

      // Add search filter for provider
      if (searchFilter) {
        providerWhereConditions.push('ss.title LIKE ?');
        providerQueryParams.push(`%${searchFilter}%`);
      }

      query = `
        SELECT
          uf.favorite_id,
          uf.user_id,
          uf.created_at AS favorited_at,

          -- Service Details from seeker_services
          ss.service_id AS listing_id,
          ss.seeker_id AS user_id,
          ss.category_id,
          ss.subcategory_id,
          ss.title,
          ss.description,
          ss.price_type,
          ss.base_price,
          ss.min_price,
          ss.max_price,
          ss.service_location,
          ss.custom_location,
          ss.estimated_duration,
          ss.duration_unit,
          ss.images,
          ss.is_active,
          ss.created_at,

          -- Seeker basic info
          seeker.username AS provider_username,
          seeker.email AS provider_email,
          seeker.phone AS provider_phone,

          -- Seeker profile info
          seeker_profile.first_name AS provider_first_name,
          seeker_profile.last_name AS provider_last_name,
          CONCAT(seeker_profile.first_name, ' ', seeker_profile.last_name) AS provider_name,
          seeker_profile.profile_picture AS provider_picture,
          seeker_profile.city,
          seeker_profile.barangay,

          -- Category Information
          COALESCE(sc.category_name, 'General') AS category,
          COALESCE(ssc.subcategory_name, 'Service') AS subcategory

        FROM user_favorites uf
        JOIN seeker_services ss ON uf.service_id = ss.service_id
        JOIN users seeker ON ss.seeker_id = seeker.user_id
        JOIN user_profiles seeker_profile ON seeker.user_id = seeker_profile.user_id
        LEFT JOIN service_subcategories ssc ON ss.subcategory_id = ssc.subcategory_id
        LEFT JOIN service_categories sc ON ss.category_id = sc.category_id
        WHERE ${providerWhereConditions.join(' AND ')} AND seeker.is_active = TRUE AND uf.service_id IS NOT NULL
        ORDER BY uf.created_at DESC
        LIMIT ${limitValue} OFFSET ${offsetValue}
      `;

      countQuery = `
        SELECT COUNT(*) as total
        FROM user_favorites uf
        JOIN seeker_services ss ON uf.service_id = ss.service_id
        JOIN users seeker ON ss.seeker_id = seeker.user_id
        LEFT JOIN service_subcategories ssc ON ss.subcategory_id = ssc.subcategory_id
        LEFT JOIN service_categories sc ON ss.category_id = sc.category_id
        WHERE ${providerWhereConditions.join(' AND ')} AND seeker.is_active = TRUE AND uf.service_id IS NOT NULL
      `;

      queryParams = providerQueryParams;
      var countQueryParams = providerQueryParams;
    } else {
      // Seeker favorites - fetch provider listings
      let seekerWhereConditions = [...whereConditions];
      let seekerQueryParams = [...queryParams];

      // Add category filter for seeker
      if (categoryFilter) {
        seekerWhereConditions.push('sc.category_name = ?');
        seekerQueryParams.push(categoryFilter);
      }

      // Add search filter for seeker
      if (searchFilter) {
        seekerWhereConditions.push('sl.title LIKE ?');
        seekerQueryParams.push(`%${searchFilter}%`);
      }

      query = `
        SELECT
          uf.favorite_id,
          uf.user_id,
          uf.created_at AS favorited_at,

          -- Service Listing Details
          sl.listing_id,
          sl.provider_id,
          sl.subcategory_id,
          sl.title,
          sl.description,
          sl.price_type,
          sl.base_price,
          sl.min_price,
          sl.max_price,
          sl.service_location,
          sl.estimated_duration,
          sl.images,
          sl.is_active,
          sl.views_count,
          sl.inquiries_count,
          sl.bookings_count,

          -- Provider basic info
          provider.username AS provider_username,
          provider.email AS provider_email,
          provider.phone AS provider_phone,

          -- Provider profile info
          provider_profile.first_name AS provider_first_name,
          provider_profile.last_name AS provider_last_name,
          CONCAT(provider_profile.first_name, ' ', provider_profile.last_name) AS provider_name,
          provider_profile.average_rating AS provider_rating,
          provider_profile.total_reviews AS provider_reviews,
          provider_profile.profile_picture AS provider_picture,
          provider_profile.city,
          provider_profile.barangay,

          -- Category Information
          COALESCE(sc.category_name, 'General') AS category,
          COALESCE(ssc.subcategory_name, 'Service') AS subcategory

        FROM user_favorites uf
        JOIN service_listings sl ON uf.listing_id = sl.listing_id
        JOIN users provider ON sl.provider_id = provider.user_id
        JOIN user_profiles provider_profile ON provider.user_id = provider_profile.user_id
        LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
        LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
        WHERE ${seekerWhereConditions.join(' AND ')} AND provider.is_active = TRUE AND uf.listing_id IS NOT NULL
        ORDER BY uf.created_at DESC
        LIMIT ${limitValue} OFFSET ${offsetValue}
      `;

      countQuery = `
        SELECT COUNT(*) as total
        FROM user_favorites uf
        JOIN service_listings sl ON uf.listing_id = sl.listing_id
        JOIN users provider ON sl.provider_id = provider.user_id
        LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
        LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
        WHERE ${seekerWhereConditions.join(' AND ')} AND provider.is_active = TRUE AND uf.listing_id IS NOT NULL
      `;

      queryParams = seekerQueryParams;
      var countQueryParams = seekerQueryParams;
    }

    const favorites = await executeQuery(query, queryParams);

    // Debug logging to check data
    console.log('🔍 Backend Favorites Debug:');
    console.log('📊 Query returned', favorites.length, 'favorites');
    if (favorites.length > 0) {
      const sample = favorites[0];
      console.log('📋 Sample favorite from DB:');
      console.log('  - listing_id:', sample.listing_id);
      console.log('  - title:', sample.title);
      console.log('  - category:', sample.category);
      console.log('  - subcategory:', sample.subcategory);
      console.log('  - provider_name:', sample.provider_name);
      console.log('  - city:', sample.city);
      console.log('  - barangay:', sample.barangay);
      console.log('  - service_location:', sample.service_location);
      console.log('  - base_price:', sample.base_price);
      console.log('  - min_price:', sample.min_price);
      console.log('  - max_price:', sample.max_price);
    }

    // Parse images for each favorite
    const favoritesWithParsedImages = favorites.map(favorite => ({
      ...favorite,
      images: favorite.images ?
        (typeof favorite.images === 'string' ? JSON.parse(favorite.images) : favorite.images) : [],
      // Format price for display
      price: favorite.base_price || favorite.min_price || favorite.max_price || null,
      // Combine location info
      location: favorite.city && favorite.barangay ?
        `${favorite.barangay}, ${favorite.city}` :
        (favorite.city || favorite.service_location || 'Not specified')
    }));

    // Get total count for pagination
    const [{ total }] = await executeQuery(countQuery, countQueryParams);

    res.json({
      success: true,
      data: favoritesWithParsedImages,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching favorites:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch favorites',
      error: error.message
    });
  }
});

// Check if a service is favorited by user
router.get('/favorites/check/:listing_id', authenticateToken, async (req, res) => {
  try {
    const { listing_id } = req.params;
    const user_id = req.user.userId;

    // Get user type to determine which column to check
    const [userInfo] = await executeQuery(
      'SELECT user_type FROM users WHERE user_id = ?',
      [user_id]
    );

    const userType = userInfo?.user_type;

    let query;
    if (userType === 'service_provider') {
      // Check service_id column for providers
      query = 'SELECT favorite_id FROM user_favorites WHERE user_id = ? AND service_id = ?';
    } else {
      // Check listing_id column for seekers
      query = 'SELECT favorite_id FROM user_favorites WHERE user_id = ? AND listing_id = ?';
    }

    const result = await executeQuery(query, [user_id, listing_id]);

    res.json({
      success: true,
      data: {
        is_favorited: result.length > 0,
        favorite_id: result.length > 0 ? result[0].favorite_id : null
      }
    });

  } catch (error) {
    console.error('Error checking favorite status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check favorite status',
      error: error.message
    });
  }
});

// Toggle favorite status (add/remove)
router.post('/favorites/toggle', authenticateToken, async (req, res) => {
  try {
    const { listing_id } = req.body;
    const user_id = req.user.userId;

    if (!listing_id) {
      return res.status(400).json({
        success: false,
        message: 'Listing ID is required'
      });
    }

    // Get user type to determine which table to check
    const [userInfo] = await executeQuery(
      'SELECT user_type FROM users WHERE user_id = ?',
      [user_id]
    );

    const userType = userInfo?.user_type;

    // Determine which column and table to use based on user type
    let checkQuery, existingQuery, deleteQuery, insertQuery;
    let checkTable, columnName;

    if (userType === 'service_provider') {
      // Providers favorite seeker services (use service_id column)
      checkTable = 'seeker_services';
      columnName = 'service_id';
      checkQuery = 'SELECT service_id FROM seeker_services WHERE service_id = ? AND is_active = TRUE';
      existingQuery = 'SELECT favorite_id FROM user_favorites WHERE user_id = ? AND service_id = ?';
      deleteQuery = 'DELETE FROM user_favorites WHERE user_id = ? AND service_id = ?';
      insertQuery = 'INSERT INTO user_favorites (user_id, service_id) VALUES (?, ?)';
    } else {
      // Seekers favorite provider listings (use listing_id column)
      checkTable = 'service_listings';
      columnName = 'listing_id';
      checkQuery = 'SELECT listing_id FROM service_listings WHERE listing_id = ? AND is_active = TRUE';
      existingQuery = 'SELECT favorite_id FROM user_favorites WHERE user_id = ? AND listing_id = ?';
      deleteQuery = 'DELETE FROM user_favorites WHERE user_id = ? AND listing_id = ?';
      insertQuery = 'INSERT INTO user_favorites (user_id, listing_id) VALUES (?, ?)';
    }

    // Check if the service/listing exists and is active
    const itemCheck = await executeQuery(checkQuery, [listing_id]);

    if (itemCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: `${userType === 'service_provider' ? 'Service' : 'Listing'} not found or not active`
      });
    }

    // Check if already favorited
    const existingFavorite = await executeQuery(existingQuery, [user_id, listing_id]);

    if (existingFavorite.length > 0) {
      // Remove from favorites
      await executeQuery(deleteQuery, [user_id, listing_id]);

      res.json({
        success: true,
        message: 'Removed from favorites',
        data: {
          is_favorited: false,
          action: 'removed'
        }
      });
    } else {
      // Add to favorites
      const result = await executeQuery(insertQuery, [user_id, listing_id]);

      res.json({
        success: true,
        message: 'Added to favorites',
        data: {
          is_favorited: true,
          action: 'added',
          favorite_id: result.insertId
        }
      });
    }

  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle favorite',
      error: error.message
    });
  }
});

// Get available categories from user's favorites
router.get('/favorites/categories', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.userId;

    const query = `
      SELECT DISTINCT sc.category_name
      FROM user_favorites uf
      JOIN service_listings sl ON uf.listing_id = sl.listing_id
      JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      JOIN service_categories sc ON ssc.category_id = sc.category_id
      WHERE uf.user_id = ? AND sl.is_active = TRUE
      ORDER BY sc.category_name ASC
    `;

    const categories = await executeQuery(query, [user_id]);

    res.json({
      success: true,
      data: categories.map(cat => cat.category_name)
    });

  } catch (error) {
    console.error('Error fetching favorite categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
});

// Get favorites count for user
router.get('/favorites/count', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.userId;

    const [result] = await executeQuery(
      `SELECT COUNT(*) as total_favorites
       FROM user_favorites uf
       JOIN service_listings sl ON uf.listing_id = sl.listing_id
       WHERE uf.user_id = ? AND sl.is_active = TRUE`,
      [user_id]
    );

    res.json({
      success: true,
      data: {
        total_favorites: result.total_favorites
      }
    });

  } catch (error) {
    console.error('Error getting favorites count:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get favorites count',
      error: error.message
    });
  }
});

// Clean up expired favorites and send notifications
router.post('/favorites/cleanup-expired', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.userId;

    // Find favorites with expired/inactive job posts
    const expiredFavoritesQuery = `
      SELECT
        uf.favorite_id,
        uf.user_id,
        uf.listing_id,
        uf.created_at as favorited_at,
        sl.title,
        sl.description,
        sl.is_active,
        sl.created_at as listing_created_at,
        CASE
          WHEN sl.is_active = FALSE THEN 'inactive'
          WHEN DATEDIFF(NOW(), sl.created_at) > 30 THEN 'expired'
          ELSE 'active'
        END as status
      FROM user_favorites uf
      JOIN service_listings sl ON uf.listing_id = sl.listing_id
      WHERE uf.user_id = ?
      AND (sl.is_active = FALSE OR DATEDIFF(NOW(), sl.created_at) > 30)
    `;

    const expiredFavorites = await executeQuery(expiredFavoritesQuery, [user_id]);

    if (expiredFavorites.length === 0) {
      return res.json({
        success: true,
        message: 'No expired favorites found',
        data: {
          removed_count: 0,
          notifications_sent: 0
        }
      });
    }

    let removedCount = 0;
    let notificationsSent = 0;

    // Process each expired favorite
    for (const favorite of expiredFavorites) {
      try {
        // Remove from favorites
        await executeQuery(
          'DELETE FROM user_favorites WHERE favorite_id = ?',
          [favorite.favorite_id]
        );
        removedCount++;

        // Create notification
        const notificationTitle = 'Favorite Job Post Expired';
        const notificationMessage = `The job post "${favorite.title}" that you favorited has ${favorite.status === 'inactive' ? 'been removed' : 'expired'} and has been automatically removed from your favorites.`;

        await executeQuery(
          `INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read, created_at)
           VALUES (?, ?, ?, ?, ?, ?, FALSE, NOW())`,
          [
            user_id,
            'favorite_expired',
            notificationTitle,
            notificationMessage,
            'favorite',
            favorite.listing_id
          ]
        );
        notificationsSent++;

        console.log(`✅ Removed expired favorite: ${favorite.title} (${favorite.status})`);
      } catch (error) {
        console.error('Error processing expired favorite:', favorite.listing_id, error);
      }
    }

    res.json({
      success: true,
      message: `Cleaned up ${removedCount} expired favorites`,
      data: {
        removed_count: removedCount,
        notifications_sent: notificationsSent,
        expired_favorites: expiredFavorites.map(fav => ({
          listing_id: fav.listing_id,
          title: fav.title,
          status: fav.status,
          favorited_at: fav.favorited_at
        }))
      }
    });

  } catch (error) {
    console.error('Error cleaning up expired favorites:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clean up expired favorites',
      error: error.message
    });
  }
});

// Trigger immediate expiry check and cleanup (for faster notifications)
router.post('/favorites/trigger-expiry-check', authenticateToken, async (req, res) => {
  try {
    const jobExpiryService = require('../services/jobExpiryService');

    console.log('🚀 User triggered immediate expiry check');
    await jobExpiryService.triggerImmediateCheck();

    res.json({
      success: true,
      message: 'Expiry check completed successfully'
    });
  } catch (error) {
    console.error('Error triggering expiry check:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to trigger expiry check',
      error: error.message
    });
  }
});

// Create test favorite expired notification (for testing purposes)
router.post('/favorites/test-notification', authenticateToken, async (req, res) => {
  try {
    const notificationManager = require('../services/NotificationManager');
    const userId = req.user.userId;
    const { jobTitle = 'Sample Job Post', listingId = 999 } = req.body;

    console.log(`🧪 Creating test favorite expired notification for user ${userId}`);

    const notificationId = await notificationManager.createTestFavoriteExpiredNotification(
      userId,
      jobTitle,
      listingId
    );

    res.json({
      success: true,
      message: 'Test favorite expired notification created successfully',
      data: {
        notification_id: notificationId,
        user_id: userId,
        job_title: jobTitle,
        listing_id: listingId
      }
    });
  } catch (error) {
    console.error('Error creating test notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create test notification',
      error: error.message
    });
  }
});

module.exports = router;