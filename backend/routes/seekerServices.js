const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads/seeker-service-images');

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
    files: 1 // Single file upload
  }
});

// Get all seeker services for authenticated user
router.get('/seeker-services', authenticateToken, async (req, res) => {
  try {
    const seekerId = req.user.userId;

    const query = `
      SELECT
        ss.*,
        sc.category_name,
        sub.subcategory_name
      FROM seeker_services ss
      JOIN service_categories sc ON ss.category_id = sc.category_id
      JOIN service_subcategories sub ON ss.subcategory_id = sub.subcategory_id
      WHERE ss.seeker_id = ?
      ORDER BY ss.updated_at DESC
    `;

    const services = await executeQuery(query, [seekerId]);

    // Parse skills_required and images JSON for each service
    const servicesWithParsedData = services.map(service => {
      let skills_required = [];
      let images = [];

      // Safe JSON parsing for skills_required
      if (service.skills_required) {
        try {
          skills_required = typeof service.skills_required === 'string'
            ? JSON.parse(service.skills_required)
            : service.skills_required;
        } catch (e) {
          console.warn('Failed to parse skills_required for service', service.service_id, ':', e.message);
          skills_required = [];
        }
      }

      // Safe JSON parsing for images
      if (service.images) {
        try {
          images = typeof service.images === 'string'
            ? JSON.parse(service.images)
            : service.images;
        } catch (e) {
          console.warn('Failed to parse images for service', service.service_id, ':', e.message);
          images = [];
        }
      }

      return {
        ...service,
        skills_required,
        images
      };
    });

    res.json({
      success: true,
      data: servicesWithParsedData
    });
  } catch (error) {
    console.error('Error fetching seeker services:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your services'
    });
  }
});

// Get public seeker services (for browsing by clients)
router.get('/seeker-services/browse', async (req, res) => {
  try {
    console.log('🔍 Browse seeker services request:', req.query);

    const {
      page = 1,
      limit = 12,
      search = '',
      category = '',
      subcategory = '',
      price_type = '',
      min_price = '',
      max_price = '',
      sort = 'newest'
    } = req.query;

    // Build WHERE conditions
    const conditions = ['ss.is_active = 1'];
    const params = [];

    // Search filter
    if (search && search.trim() !== '') {
      conditions.push('(ss.title LIKE ? OR ss.description LIKE ?)');
      const searchTerm = `%${search.trim()}%`;
      params.push(searchTerm, searchTerm);
      console.log('🔎 Adding search filter:', search);
    }

    // Category filter
    if (category) {
      conditions.push('ss.category_id = ?');
      params.push(category);
      console.log('📁 Adding category filter:', category);
    }

    // Subcategory filter
    if (subcategory) {
      conditions.push('ss.subcategory_id = ?');
      params.push(subcategory);
      console.log('📂 Adding subcategory filter:', subcategory);
    }

    // Price type filter
    if (price_type) {
      conditions.push('ss.price_type = ?');
      params.push(price_type);
      console.log('💰 Adding price type filter:', price_type);
    }

    // Price range filters
    if (min_price) {
      conditions.push('(ss.base_price >= ? OR ss.min_price >= ?)');
      params.push(min_price, min_price);
      console.log('💵 Adding min price filter:', min_price);
    }

    if (max_price) {
      conditions.push('(ss.base_price <= ? OR ss.max_price <= ?)');
      params.push(max_price, max_price);
      console.log('💴 Adding max price filter:', max_price);
    }

    // Build ORDER BY clause
    let orderBy = 'ss.created_at DESC';
    if (sort === 'price_low') {
      orderBy = 'COALESCE(ss.base_price, ss.min_price, 999999) ASC';
    } else if (sort === 'price_high') {
      orderBy = 'COALESCE(ss.base_price, ss.max_price, 0) DESC';
    } else if (sort === 'title') {
      orderBy = 'ss.title ASC';
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT
        ss.*,
        sc.category_name,
        sub.subcategory_name,
        up.first_name,
        up.last_name,
        up.profile_picture,
        up.average_rating,
        up.total_reviews
      FROM seeker_services ss
      LEFT JOIN service_categories sc ON ss.category_id = sc.category_id
      LEFT JOIN service_subcategories sub ON ss.subcategory_id = sub.subcategory_id
      LEFT JOIN users u ON ss.seeker_id = u.user_id
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT 50
    `;

    console.log('🔗 Executing query with filters...');
    console.log('📋 Query:', query);
    console.log('📋 Params:', params);
    const services = await executeQuery(query, params);

    console.log('📊 Services found:', services.length);

    const total = services.length;

    // Parse skills_required and images JSON for each service
    const servicesWithParsedData = services.map(service => {
      let skills_required = [];
      let images = [];

      // Safe JSON parsing for skills_required
      if (service.skills_required) {
        try {
          skills_required = typeof service.skills_required === 'string'
            ? JSON.parse(service.skills_required)
            : service.skills_required;
        } catch (e) {
          console.warn('Failed to parse skills_required for service', service.service_id, ':', e.message);
          skills_required = [];
        }
      }

      // Safe JSON parsing for images
      if (service.images) {
        try {
          images = typeof service.images === 'string'
            ? JSON.parse(service.images)
            : service.images;
        } catch (e) {
          console.warn('Failed to parse images for service', service.service_id, ':', e.message);
          images = [];
        }
      }

      return {
        ...service,
        skills_required,
        images
      };
    });

    res.json({
      success: true,
      data: servicesWithParsedData,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error browsing seeker services:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch services'
    });
  }
});

// Create new seeker service
router.post('/seeker-services', authenticateToken, async (req, res) => {
  try {
    const seekerId = req.user.userId;
    const {
      title,
      description,
      category_id,
      subcategory_id,
      price_type,
      base_price,
      min_price,
      max_price,
      estimated_duration,
      duration_unit,
      service_location,
      custom_location,
      availability,
      skills_required,
      is_active
    } = req.body;

    // Validation
    if (!title || !description || !category_id || !subcategory_id) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, category, and subcategory are required'
      });
    }

    // Validate price based on price_type
    if (price_type !== 'negotiable') {
      if (price_type === 'fixed' && !base_price) {
        return res.status(400).json({
          success: false,
          message: 'Base price is required for fixed pricing'
        });
      }
      if (price_type === 'hourly' && (!min_price || !max_price)) {
        return res.status(400).json({
          success: false,
          message: 'Min and max prices are required for hourly pricing'
        });
      }
    }

    const query = `
      INSERT INTO seeker_services (
        seeker_id, category_id, subcategory_id, title, description,
        price_type, base_price, min_price, max_price,
        estimated_duration, duration_unit, service_location, custom_location,
        availability, skills_required, images, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const skillsJson = skills_required ? JSON.stringify(skills_required) : null;
    const imagesJson = req.body.images ? JSON.stringify(req.body.images) : null;

    const result = await executeQuery(query, [
      seekerId, category_id, subcategory_id, title, description,
      price_type, base_price || null, min_price || null, max_price || null,
      estimated_duration || null, duration_unit || 'hours', service_location || 'provider_location',
      custom_location || null, availability || null, skillsJson, imagesJson, is_active !== false
    ]);

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: { service_id: result.insertId }
    });
  } catch (error) {
    console.error('Error creating seeker service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create service'
    });
  }
});

// Update seeker service
router.put('/seeker-services/:serviceId', authenticateToken, async (req, res) => {
  try {
    const seekerId = req.user.userId;
    const serviceId = req.params.serviceId;
    const {
      title,
      description,
      category_id,
      subcategory_id,
      price_type,
      base_price,
      min_price,
      max_price,
      estimated_duration,
      duration_unit,
      service_location,
      custom_location,
      availability,
      skills_required,
      is_active
    } = req.body;

    // Check if service exists and belongs to user
    const checkQuery = 'SELECT service_id FROM seeker_services WHERE service_id = ? AND seeker_id = ?';
    const existing = await executeQuery(checkQuery, [serviceId, seekerId]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or unauthorized'
      });
    }

    const query = `
      UPDATE seeker_services SET
        title = ?, description = ?, category_id = ?, subcategory_id = ?,
        price_type = ?, base_price = ?, min_price = ?, max_price = ?,
        estimated_duration = ?, duration_unit = ?, service_location = ?, custom_location = ?,
        availability = ?, skills_required = ?, images = ?, is_active = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE service_id = ? AND seeker_id = ?
    `;

    const skillsJson = skills_required ? JSON.stringify(skills_required) : null;
    const imagesJson = req.body.images ? JSON.stringify(req.body.images) : null;

    await executeQuery(query, [
      title, description, category_id, subcategory_id,
      price_type, base_price || null, min_price || null, max_price || null,
      estimated_duration || null, duration_unit || 'hours', service_location || 'provider_location',
      custom_location || null, availability || null, skillsJson, imagesJson, is_active !== false,
      serviceId, seekerId
    ]);

    res.json({
      success: true,
      message: 'Service updated successfully'
    });
  } catch (error) {
    console.error('Error updating seeker service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service'
    });
  }
});

// Delete seeker service
router.delete('/seeker-services/:serviceId', authenticateToken, async (req, res) => {
  try {
    const seekerId = req.user.userId;
    const serviceId = req.params.serviceId;

    const query = 'DELETE FROM seeker_services WHERE service_id = ? AND seeker_id = ?';
    const result = await executeQuery(query, [serviceId, seekerId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or unauthorized'
      });
    }

    res.json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting seeker service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete service'
    });
  }
});

// Get single seeker service
router.get('/seeker-services/:serviceId', async (req, res) => {
  try {
    const serviceId = req.params.serviceId;

    const query = `
      SELECT
        ss.*,
        sc.category_name,
        sub.subcategory_name,
        up.first_name,
        up.last_name,
        up.profile_picture,
        up.average_rating,
        up.total_reviews,
        up.bio
      FROM seeker_services ss
      JOIN service_categories sc ON ss.category_id = sc.category_id
      JOIN service_subcategories sub ON ss.subcategory_id = sub.subcategory_id
      JOIN users u ON ss.seeker_id = u.user_id
      JOIN user_profiles up ON u.user_id = up.user_id
      WHERE ss.service_id = ? AND ss.is_active = true
    `;

    const services = await executeQuery(query, [serviceId]);

    if (services.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const service = services[0];

    // Safe JSON parsing for skills_required
    try {
      service.skills_required = service.skills_required
        ? (typeof service.skills_required === 'string'
           ? JSON.parse(service.skills_required)
           : service.skills_required)
        : [];
    } catch (e) {
      console.warn('Failed to parse skills_required for service', service.service_id, ':', e.message);
      service.skills_required = [];
    }

    // Safe JSON parsing for images
    try {
      service.images = service.images
        ? (typeof service.images === 'string'
           ? JSON.parse(service.images)
           : service.images)
        : [];
    } catch (e) {
      console.warn('Failed to parse images for service', service.service_id, ':', e.message);
      service.images = [];
    }

    // Increment view count
    const updateViewQuery = 'UPDATE seeker_services SET views_count = views_count + 1 WHERE service_id = ?';
    await executeQuery(updateViewQuery, [serviceId]);

    res.json({
      success: true,
      data: service
    });
  } catch (error) {
    console.error('Error fetching seeker service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service'
    });
  }
});

// Toggle service active status
router.patch('/seeker-services/:serviceId/toggle', authenticateToken, async (req, res) => {
  try {
    const seekerId = req.user.userId;
    const serviceId = req.params.serviceId;

    const query = `
      UPDATE seeker_services
      SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
      WHERE service_id = ? AND seeker_id = ?
    `;

    const result = await executeQuery(query, [serviceId, seekerId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or unauthorized'
      });
    }

    res.json({
      success: true,
      message: 'Service status updated successfully'
    });
  } catch (error) {
    console.error('Error toggling service status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service status'
    });
  }
});

// Upload image for seeker service
router.post('/seeker-services/upload-image', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded'
      });
    }

    // Create the image URL relative to the server
    const imageUrl = `/uploads/seeker-service-images/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload image'
    });
  }
});

module.exports = router;