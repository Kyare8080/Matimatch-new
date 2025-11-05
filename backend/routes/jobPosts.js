const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const jobExpiryService = require('../services/jobExpiryService');
const router = express.Router();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads/job-images');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Generate unique filename: timestamp-userid-originalname
    const uniqueName = `${Date.now()}-${req.user?.userId || 'anonymous'}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  // Allow only image files
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Maximum 5 files
  }
});

// Create a middleware that handles both files and fields
const uploadMiddleware = upload.array('images', 5);

// Get all job posts for authenticated user (service provider)
router.get('/job-posts', authenticateToken, async (req, res) => {
  try {
    // First, check for any expired posts that need to be deleted
    await jobExpiryService.checkExpiredJobs();

    // Check if we should include inactive posts (for provider dashboard)
    const includeInactive = req.query.include_inactive === 'true';

    // Build query based on include_inactive parameter
    let whereClause = 'WHERE sl.provider_id = ?';
    if (!includeInactive) {
      whereClause += ' AND sl.is_active = TRUE';
    }

    const query = `
      SELECT
        sl.*,
        sc.category_id as category_id,
        sc.category_name,
        ssc.subcategory_name
      FROM service_listings sl
      LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
      ${whereClause}
      ORDER BY sl.created_at DESC
    `;

    const jobPosts = await executeQuery(query, [req.user.userId]);
    
    // Debug: Log what we're getting from database
    console.log('Retrieved job posts sample:', jobPosts.length > 0 ? {
      id: jobPosts[0].listing_id,
      title: jobPosts[0].title,
      category_id: jobPosts[0].category_id,
      subcategory_id: jobPosts[0].subcategory_id,
      estimated_duration: jobPosts[0].estimated_duration,
      base_price: jobPosts[0].base_price,
      service_date: jobPosts[0].service_date,
      service_time: jobPosts[0].service_time,
      expiry_datetime: jobPosts[0].expiry_datetime,
      service_location: jobPosts[0].service_location,
      available_columns: Object.keys(jobPosts[0])
    } : 'No job posts found');
    
    res.json({
      success: true,
      data: jobPosts
    });
  } catch (error) {
    console.error('Error fetching job posts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job posts',
      error: error.message
    });
  }
});

// Get single job post by ID
router.get('/job-posts/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        sl.*,
        sc.category_name,
        ssc.subcategory_name
      FROM service_listings sl
      LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
      WHERE sl.listing_id = ? AND sl.provider_id = ?
    `;
    
    const [jobPost] = await executeQuery(query, [id, req.user.userId]);
    if (!jobPost) {
      return res.status(404).json({
        success: false,
        message: 'Job post not found'
      });
    }
    
    res.json({
      success: true,
      data: jobPost
    });
  } catch (error) {
    console.error('Error fetching job post:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job post',
      error: error.message
    });
  }
});

// Create new job post
router.post('/job-posts', authenticateToken, (req, res, next) => {
  console.log('🔍 Content-Type:', req.get('Content-Type'));
  console.log('🔍 Before multer - req.body:', req.body);

  uploadMiddleware(req, res, (err) => {
    if (err) {
      console.error('❌ Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    console.log('✅ After multer - req.body:', req.body);
    next();
  });
}, async (req, res) => {
  try {
    console.log('📥 Received job post creation request');
    console.log('📦 Request body:', req.body);
    console.log('📎 Files:', req.files ? req.files.length : 0);

    const {
      title,
      description,
      subcategory_id,
      budget_min,
      budget_max,
      budget_type,
      estimated_duration,
      duration_unit,
      base_price,
      service_date,
      service_time,
      expiry_datetime,
      expiry_type,
      location,
      is_active
    } = req.body;

    console.log('✅ Extracted fields:', {
      title,
      description,
      subcategory_id,
      budget_type,
      location
    });

    if (!title || !description || !subcategory_id) {
      // Clean up uploaded files if validation fails
      if (req.files) {
        req.files.forEach(file => {
          try {
            fs.unlinkSync(file.path);
          } catch (err) {
            console.error('Error deleting file:', err);
          }
        });
      }
      
      return res.status(400).json({
        success: false,
        message: 'Title, description, and subcategory are required'
      });
    }

    // Map frontend budget_type to service_listings price_type
    let price_type = 'fixed';
    if (budget_type === 'hourly') price_type = 'hourly';
    else if (budget_type === 'negotiable') price_type = 'negotiable';

    // Map location to service_location
    let service_location = location || 'both';
    if (location === 'custom') {
      service_location = 'both'; // Map custom to both since it's flexible location
    }

    // Process uploaded images
    let images = null;
    if (req.files && req.files.length > 0) {
      const imageInfo = req.files.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        path: `/uploads/job-images/${file.filename}`,
        size: file.size,
        mimetype: file.mimetype
      }));
      images = JSON.stringify(imageInfo);
      console.log('Processed images:', images); // Debug log
    }

    // Handle expiry based on expiry_type
    let finalExpiryDateTime = null;
    if (expiry_type === 'specific_date' && expiry_datetime) {
      finalExpiryDateTime = expiry_datetime;
    }
    // For 'until_changed', expiry_datetime stays null (no expiry)

    console.log('Inserting job post with data:', {
      provider_id: req.user.userId,
      subcategory_id,
      title,
      description,
      price_type,
      budget_min: budget_min || null,
      budget_max: budget_max || null,
      service_location,
      images: images ? 'IMAGE_DATA' : null,
      is_active: is_active !== false,
      estimated_duration: estimated_duration || null,
      duration_unit: duration_unit || 'hours',
      base_price: base_price || null,
      service_date: service_date || null,
      service_time: service_time || null,
      expiry_type: expiry_type || 'specific_date',
      expiry_datetime: finalExpiryDateTime
    });

    const query = `
      INSERT INTO service_listings (
        provider_id, subcategory_id, title, description, 
        price_type, min_price, max_price, service_location, images, is_active,
        estimated_duration, duration_unit, base_price, service_date, service_time, expiry_datetime
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const result = await executeQuery(query, [
      req.user.userId, 
      subcategory_id, 
      title, 
      description,
      price_type,
      budget_min || null,
      budget_max || null,
      service_location,
      images,
      is_active !== false,
      estimated_duration || null,
      duration_unit || 'hours',
      base_price || null,
      service_date || null,
      service_time || null,
      finalExpiryDateTime
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Job post created successfully',
      data: {
        id: result.insertId,
        title,
        description,
        images: images ? JSON.parse(images) : []
      }
    });
  } catch (error) {
    console.error('Error creating job post:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    
    // Clean up uploaded files on error
    if (req.files) {
      req.files.forEach(file => {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.error('Error deleting file:', err);
        }
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create job post',
      error: error.message,
      details: error.sqlMessage || error.message
    });
  }
});

// Update job post
router.put('/job-posts/:id', authenticateToken, (req, res, next) => {
  uploadMiddleware(req, res, (err) => {
    if (err) {
      console.error('❌ Multer error:', err);
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }
    next();
  });
}, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      subcategory_id,
      budget_min,
      budget_max,
      budget_type,
      estimated_duration,
      duration_unit,
      base_price,
      service_date,
      service_time,
      expiry_datetime,
      expiry_type,
      location,
      is_active
    } = req.body;

    if (!title || !description || !subcategory_id) {
      // Clean up uploaded files if validation fails
      if (req.files) {
        req.files.forEach(file => {
          try {
            fs.unlinkSync(file.path);
          } catch (err) {
            console.error('Error deleting file:', err);
          }
        });
      }
      
      return res.status(400).json({
        success: false,
        message: 'Title, description, and subcategory are required'
      });
    }

    // Map frontend budget_type to service_listings price_type
    let price_type = 'fixed';
    if (budget_type === 'hourly') price_type = 'hourly';
    else if (budget_type === 'negotiable') price_type = 'negotiable';

    // Map location to service_location
    let service_location = location || 'both';
    if (location === 'custom') {
      service_location = 'both'; // Map custom to both since it's flexible location
    }

    // Process uploaded images if any
    let images = null;
    if (req.files && req.files.length > 0) {
      const imageInfo = req.files.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        path: `/uploads/job-images/${file.filename}`,
        size: file.size,
        mimetype: file.mimetype
      }));
      images = JSON.stringify(imageInfo);
      console.log('Updated images:', images); // Debug log
    }

    // Handle expiry based on expiry_type
    let finalExpiryDateTime = null;
    if (expiry_type === 'specific_date' && expiry_datetime) {
      finalExpiryDateTime = expiry_datetime;
    }
    // For 'until_changed', expiry_datetime stays null (no expiry)

    console.log('Updating job post with data:', {
      listing_id: id,
      title,
      description,
      subcategory_id,
      price_type,
      budget_min: budget_min || null,
      budget_max: budget_max || null,
      service_location,
      images: images ? 'IMAGE_DATA' : 'NO_CHANGE',
      is_active: is_active !== false,
      estimated_duration: estimated_duration || null,
      duration_unit: duration_unit || 'hours',
      base_price: base_price || null,
      service_date: service_date || null,
      service_time: service_time || null,
      expiry_type: expiry_type || 'specific_date',
      expiry_datetime: finalExpiryDateTime
    });

    // Build dynamic query based on whether images were uploaded
    let query, queryParams;
    
    if (images) {
      query = `
        UPDATE service_listings 
        SET title = ?, description = ?, subcategory_id = ?,
            price_type = ?, min_price = ?, max_price = ?, service_location = ?,
            images = ?, is_active = ?, estimated_duration = ?, duration_unit = ?, 
            base_price = ?, service_date = ?, service_time = ?, expiry_datetime = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE listing_id = ? AND provider_id = ?
      `;
      queryParams = [
        title, description, subcategory_id,
        price_type, budget_min || null, budget_max || null, service_location,
        images, is_active !== false, estimated_duration || null, duration_unit || 'hours',
        base_price || null, service_date || null, service_time || null, finalExpiryDateTime,
        id, req.user.userId
      ];
    } else {
      query = `
        UPDATE service_listings 
        SET title = ?, description = ?, subcategory_id = ?,
            price_type = ?, min_price = ?, max_price = ?, service_location = ?,
            is_active = ?, estimated_duration = ?, duration_unit = ?, 
            base_price = ?, service_date = ?, service_time = ?, expiry_datetime = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE listing_id = ? AND provider_id = ?
      `;
      queryParams = [
        title, description, subcategory_id,
        price_type, budget_min || null, budget_max || null, service_location,
        is_active !== false, estimated_duration || null, duration_unit || 'hours',
        base_price || null, service_date || null, service_time || null, finalExpiryDateTime,
        id, req.user.userId
      ];
    }
    
    const result = await executeQuery(query, queryParams);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job post not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Job post updated successfully'
    });
  } catch (error) {
    console.error('Error updating job post:', error);
    
    // Clean up uploaded files on error
    if (req.files) {
      req.files.forEach(file => {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.error('Error deleting file:', err);
        }
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to update job post',
      error: error.message
    });
  }
});

// Toggle job post active status
router.patch('/job-posts/:id/toggle', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      UPDATE service_listings 
      SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
      WHERE listing_id = ? AND provider_id = ?
    `;
    
    const result = await executeQuery(query, [id, req.user.userId]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job post not found'
      });
    }
    
    const [updatedPost] = await executeQuery(
      'SELECT is_active FROM service_listings WHERE listing_id = ?', 
      [id]
    );
    
    res.json({
      success: true,
      message: `Job post ${updatedPost.is_active ? 'activated' : 'deactivated'} successfully`,
      data: { is_active: updatedPost.is_active }
    });
  } catch (error) {
    console.error('Error toggling job post status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle job post status',
      error: error.message
    });
  }
});

// Delete job post
router.delete('/job-posts/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = 'DELETE FROM service_listings WHERE listing_id = ? AND provider_id = ?';
    const result = await executeQuery(query, [id, req.user.userId]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job post not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Job post deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting job post:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete job post',
      error: error.message
    });
  }
});

// Get subcategory pricing data
router.get('/subcategories/:id/pricing', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        base_price_hourly,
        base_price_per_service,
        base_price_daily,
        min_price,
        max_price,
        estimated_duration_hours
      FROM service_subcategories 
      WHERE subcategory_id = ?
    `;
    
    const [pricing] = await executeQuery(query, [id]);
    
    if (!pricing) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory pricing not found'
      });
    }
    
    res.json({
      success: true,
      data: pricing
    });
  } catch (error) {
    console.error('Error fetching subcategory pricing:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pricing data',
      error: error.message
    });
  }
});

// Get public job posts (for service seekers)
router.get('/public/job-posts', async (req, res) => {
  try {
    const { 
      category_id, 
      subcategory_id, 
      budget_min, 
      budget_max, 
      job_type, 
      urgency, 
      location, 
      experience_level,
      page = 1, 
      limit = 20 
    } = req.query;

    let whereConditions = ['jp.is_active = TRUE'];
    let queryParams = [];

    // Add expiry check - only show posts that haven't expired
    whereConditions.push('(jp.expiry_date IS NULL OR jp.expiry_date > NOW())');

    if (category_id) {
      whereConditions.push('jp.category_id = ?');
      queryParams.push(category_id);
    }

    if (subcategory_id) {
      whereConditions.push('jp.subcategory_id = ?');
      queryParams.push(subcategory_id);
    }

    if (budget_min) {
      whereConditions.push('(jp.budget_max IS NULL OR jp.budget_max >= ?)');
      queryParams.push(budget_min);
    }

    if (budget_max) {
      whereConditions.push('(jp.budget_min IS NULL OR jp.budget_min <= ?)');
      queryParams.push(budget_max);
    }

    if (job_type) {
      whereConditions.push('jp.job_type = ?');
      queryParams.push(job_type);
    }

    if (urgency) {
      whereConditions.push('jp.urgency = ?');
      queryParams.push(urgency);
    }

    if (location) {
      whereConditions.push('jp.location LIKE ?');
      queryParams.push(`%${location}%`);
    }

    if (experience_level) {
      whereConditions.push('(jp.experience_level = ? OR jp.experience_level = "any")');
      queryParams.push(experience_level);
    }

    const offset = (page - 1) * limit;
    queryParams.push(parseInt(limit), offset);

    const query = `
      SELECT 
        jp.*,
        sc.category_name,
        ssc.subcategory_name,
        u.business_name as provider_name,
        u.profile_picture as provider_avatar
      FROM job_posts jp
      LEFT JOIN service_categories sc ON jp.category_id = sc.category_id
      LEFT JOIN service_subcategories ssc ON jp.subcategory_id = ssc.subcategory_id
      LEFT JOIN users u ON jp.provider_id = u.user_id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY 
        CASE 
          WHEN jp.urgency = 'urgent' THEN 1 
          WHEN jp.urgency = 'normal' THEN 2 
          ELSE 3 
        END,
        jp.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const jobPosts = await executeQuery(query, queryParams);
    
    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM job_posts jp
      WHERE ${whereConditions.slice(0, -2).join(' AND ')}
    `;
    
    const [{ total }] = await executeQuery(countQuery, queryParams.slice(0, -2));
    
    res.json({
      success: true,
      data: jobPosts,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching public job posts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job posts',
      error: error.message
    });
  }
});

// Get all active service listings for service seekers (browse services)
router.get('/job-posts/browse/services', async (req, res) => {
  try {
    const {
      category_id,
      subcategory_id,
      min_price,
      max_price,
      location,
      search,
      service_date,
      page = 1,
      limit = 20
    } = req.query;

    let whereConditions = ['sl.is_active = TRUE'];
    let queryParams = [];

    // Add expiry check - only show listings that haven't expired
    whereConditions.push('(sl.expiry_datetime IS NULL OR sl.expiry_datetime > NOW())');

    // Search by title and description
    if (search) {
      whereConditions.push('(sl.title LIKE ? OR sl.description LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    // Filter by category
    if (category_id) {
      whereConditions.push('sc.category_id = ?');
      queryParams.push(category_id);
    }

    // Filter by subcategory
    if (subcategory_id) {
      whereConditions.push('sl.subcategory_id = ?');
      queryParams.push(subcategory_id);
    }

    // Filter by price range
    if (min_price) {
      whereConditions.push('(sl.base_price IS NULL OR sl.base_price >= ? OR sl.min_price IS NULL OR sl.min_price >= ?)');
      queryParams.push(min_price, min_price);
    }

    if (max_price) {
      whereConditions.push('(sl.base_price IS NULL OR sl.base_price <= ? OR sl.max_price IS NULL OR sl.max_price <= ?)');
      queryParams.push(max_price, max_price);
    }

    // Filter by location (service_location)
    if (location) {
      whereConditions.push('(sl.service_location = ? OR sl.service_location = "both")');
      queryParams.push(location);
    }

    // Filter by service date if provided
    if (service_date) {
      whereConditions.push('(sl.service_date IS NULL OR sl.service_date = ?)');
      queryParams.push(service_date);
    }

    const offset = (page - 1) * limit;
    const limitValue = parseInt(limit);
    const offsetValue = parseInt(offset);

    const query = `
      SELECT
        sl.listing_id,
        sl.title,
        sl.description,
        sl.price_type,
        sl.base_price,
        sl.min_price,
        sl.max_price,
        sl.service_location,
        sl.estimated_duration,
        sl.duration_unit,
        sl.service_date,
        sl.service_time,
        sl.images,
        sl.created_at,
        sc.category_id,
        sc.category_name,
        ssc.subcategory_id,
        ssc.subcategory_name,
        u.user_id as provider_id,
        COALESCE(CONCAT(up.first_name, ' ', up.last_name), u.username) as provider_name,
        u.phone as provider_phone,
        COALESCE(pr.average_rating, 0) as provider_rating,
        COALESCE(pr.total_reviews, 0) as provider_review_count
      FROM service_listings sl
      LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
      LEFT JOIN users u ON sl.provider_id = u.user_id
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      LEFT JOIN (
        SELECT
          reviewee_id as provider_id,
          AVG(rating) as average_rating,
          COUNT(*) as total_reviews
        FROM reviews
        WHERE review_type = 'seeker_to_provider' AND is_published = 1
        GROUP BY reviewee_id
      ) pr ON sl.provider_id = pr.provider_id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY sl.created_at DESC
      LIMIT ${limitValue} OFFSET ${offsetValue}
    `;

    const services = await executeQuery(query, queryParams);

    // Parse images JSON for each service
    const servicesWithParsedImages = services.map(service => ({
      ...service,
      images: service.images ?
        (typeof service.images === 'string' ? JSON.parse(service.images) : service.images) : []
    }));

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM service_listings sl
      LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
      WHERE ${whereConditions.join(' AND ')}
    `;

    const [{ total }] = await executeQuery(countQuery, queryParams);

    res.json({
      success: true,
      data: servicesWithParsedImages,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching browse services:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch services',
      error: error.message
    });
  }
});

// Get single service listing details for service seekers
router.get('/job-posts/browse/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT
        sl.*,
        sc.category_id,
        sc.category_name,
        ssc.subcategory_name,
        u.user_id as provider_id,
        CONCAT(up.first_name, ' ', up.last_name) as provider_name,
        u.phone as provider_phone,
        u.email as provider_email,
        u.created_at as provider_since,
        COALESCE(pr.average_rating, 0) as provider_rating,
        COALESCE(pr.total_reviews, 0) as provider_review_count
      FROM service_listings sl
      LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      LEFT JOIN service_categories sc ON ssc.category_id = sc.category_id
      LEFT JOIN users u ON sl.provider_id = u.user_id
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      LEFT JOIN (
        SELECT
          reviewee_id as provider_id,
          AVG(rating) as average_rating,
          COUNT(*) as total_reviews
        FROM reviews
        WHERE review_type = 'seeker_to_provider' AND is_published = 1
        GROUP BY reviewee_id
      ) pr ON sl.provider_id = pr.provider_id
      WHERE sl.listing_id = ? AND sl.is_active = TRUE
    `;

    const [service] = await executeQuery(query, [id]);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or not available'
      });
    }

    // Parse images JSON
    service.images = service.images ?
      (typeof service.images === 'string' ? JSON.parse(service.images) : service.images) : [];

    // Get related services from same category
    const relatedQuery = `
      SELECT
        sl.listing_id,
        sl.title,
        sl.base_price,
        sl.min_price,
        sl.max_price,
        sl.price_type,
        CONCAT(up.first_name, ' ', up.last_name) as provider_name,
        COALESCE(pr.average_rating, 0) as provider_rating
      FROM service_listings sl
      LEFT JOIN service_subcategories ssc ON sl.subcategory_id = ssc.subcategory_id
      LEFT JOIN users u ON sl.provider_id = u.user_id
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      LEFT JOIN (
        SELECT reviewee_id as provider_id, AVG(rating) as average_rating
        FROM reviews WHERE review_type = 'seeker_to_provider' AND is_published = 1
        GROUP BY reviewee_id
      ) pr ON sl.provider_id = pr.provider_id
      WHERE ssc.category_id = ? AND sl.listing_id != ? AND sl.is_active = TRUE
      ORDER BY RAND()
      LIMIT 4
    `;

    const relatedServices = await executeQuery(relatedQuery, [service.category_id, id]);

    res.json({
      success: true,
      data: {
        ...service,
        related_services: relatedServices
      }
    });
  } catch (error) {
    console.error('Error fetching service details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service details',
      error: error.message
    });
  }
});

// Get job post expiry status
router.get('/job-posts/:id/expiry-status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify job belongs to user
    const jobCheck = await executeQuery(
      'SELECT provider_id FROM service_listings WHERE listing_id = ?',
      [id]
    );

    if (jobCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job post not found'
      });
    }

    if (jobCheck[0].provider_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const expiryStatus = await jobExpiryService.getJobExpiryStatus(id);

    res.json({
      success: true,
      data: expiryStatus
    });
  } catch (error) {
    console.error('Error getting job expiry status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get expiry status',
      error: error.message
    });
  }
});

module.exports = router;