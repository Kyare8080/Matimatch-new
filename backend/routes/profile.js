// routes/profile.js - User Profile Management API
const express = require('express');
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/profile - Get current user's profile
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get basic user info
    const userQuery = `
      SELECT u.*, up.*
      FROM users u
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      WHERE u.user_id = ?
    `;

    const [user] = await executeQuery(userQuery, [userId]);

    if (!user) {
      return res.status(404).json({ message: 'User profile not found' });
    }

    // Parse and format the profile data
    const profile = {
      ...user,
      experiences: [], // Will be populated from separate table if needed
      education: [] // Will be populated from separate table if needed
    };
    
    // Get location history
    const locationQuery = `
      SELECT city, state, country, start_date, end_date, is_current
      FROM user_locations
      WHERE user_id = ?
      ORDER BY is_current DESC, end_date DESC
    `;
    const locations = await executeQuery(locationQuery, [userId]);
    
    // Get service history stats
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT b.booking_id) as total_bookings,
        COUNT(DISTINCT r.review_id) as total_reviews,
        AVG(r.rating) as avg_rating,
        COUNT(DISTINCT f.favorite_id) as total_favorites
      FROM users u
      LEFT JOIN bookings b ON (u.user_id = b.seeker_id OR u.user_id = b.provider_id)
      LEFT JOIN reviews r ON u.user_id = r.reviewer_id
      LEFT JOIN favorites f ON u.user_id = f.user_id
      WHERE u.user_id = ?
    `;
    const [stats] = await executeQuery(statsQuery, [userId]);
    
    res.json({
      profile,
      locations,
      stats: stats || {}
    });
    
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// PUT /api/profile - Update user profile
router.put('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      full_name,
      first_name,
      middle_name,
      last_name,
      email,
      phone,
      bio,
      specialization,
      experience_level,
      hourly_rate,
      availability,
      website,
      experiences,
      education,
      location
    } = req.body;
    
    const queries = [];
    
    // Update users table (only fields that exist)
    queries.push({
      query: `UPDATE users SET email = ?, phone = ?, updated_at = NOW() WHERE user_id = ?`,
      params: [email, phone, userId]
    });
    
    // Update user_profiles table with name fields
    // First ensure a profile exists, if not create a minimal one
    queries.push({
      query: `
        INSERT IGNORE INTO user_profiles (user_id, first_name, last_name, updated_at)
        VALUES (?, 'User', 'Name', NOW())
      `,
      params: [userId]
    });

    // Prepare name fields
    let updateFirstName, updateMiddleName, updateLastName;

    if (first_name && last_name) {
      // Use individual name fields if provided
      updateFirstName = first_name;
      updateMiddleName = middle_name || '';
      updateLastName = last_name;
    } else if (full_name && full_name.trim()) {
      // Fallback to splitting full_name
      const nameParts = full_name.trim().split(' ');
      updateFirstName = nameParts[0] || 'User';
      updateMiddleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : '';
      updateLastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : 'Name';
    } else {
      // Keep existing values, just update basic profile
      updateFirstName = null;
      updateMiddleName = null;
      updateLastName = null;
    }

    // Build update query for basic profile info
    if (updateFirstName !== null) {
      queries.push({
        query: `UPDATE user_profiles SET first_name = ?, middle_name = ?, last_name = ?, updated_at = NOW() WHERE user_id = ?`,
        params: [updateFirstName, updateMiddleName, updateLastName, userId]
      });
    }
    
    await executeTransaction(queries);

    // Fetch updated user data to return
    const updatedUserQuery = `
      SELECT u.*, up.*
      FROM users u
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      WHERE u.user_id = ?
    `;

    const [updatedUser] = await executeQuery(updatedUserQuery, [userId]);

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    });
    
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

// POST /api/profile/location - Add new location to history
router.post('/location', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { city, state, country, start_date, is_current } = req.body;
    
    const queries = [];
    
    // If this is current location, set all others to not current
    if (is_current) {
      queries.push({
        query: `UPDATE user_locations SET is_current = FALSE WHERE user_id = ?`,
        params: [userId]
      });
    }
    
    // Insert new location
    queries.push({
      query: `
        INSERT INTO user_locations (user_id, city, state, country, start_date, is_current)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      params: [userId, city, state, country, start_date, is_current]
    });
    
    await executeTransaction(queries);
    
    res.json({ message: 'Location added successfully' });
    
  } catch (error) {
    console.error('Location add error:', error);
    res.status(500).json({ message: 'Error adding location' });
  }
});

// GET /api/profile/preferences - Get user service preferences
router.get('/preferences', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const query = `
      SELECT 
        upc.category_name,
        up.budget_min,
        up.budget_max,
        up.notification_bookings,
        up.notification_recommendations,
        up.notification_messages,
        up.notification_marketing
      FROM user_profiles up
      LEFT JOIN user_profile_categories upc ON up.profile_id = upc.profile_id
      WHERE up.user_id = ?
    `;
    
    const preferences = await executeQuery(query, [userId]);
    
    res.json({ preferences });
    
  } catch (error) {
    console.error('Preferences fetch error:', error);
    res.status(500).json({ message: 'Error fetching preferences' });
  }
});

// PUT /api/profile/preferences - Update user preferences
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      categories,
      budget_min,
      budget_max,
      notifications
    } = req.body;
    
    const queries = [];
    
    // Update notification preferences
    queries.push({
      query: `
        UPDATE user_profiles SET
        budget_min = ?,
        budget_max = ?,
        notification_bookings = ?,
        notification_recommendations = ?,
        notification_messages = ?,
        notification_marketing = ?
        WHERE user_id = ?
      `,
      params: [
        budget_min,
        budget_max,
        notifications?.bookings || false,
        notifications?.recommendations || false,
        notifications?.messages || false,
        notifications?.marketing || false,
        userId
      ]
    });
    
    await executeTransaction(queries);
    
    res.json({ message: 'Preferences updated successfully' });
    
  } catch (error) {
    console.error('Preferences update error:', error);
    res.status(500).json({ message: 'Error updating preferences' });
  }
});

// GET /api/profile/stats - Get detailed user statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get comprehensive stats based on user type
    const statsQuery = `
      SELECT 
        u.user_type,
        COUNT(DISTINCT CASE WHEN b.seeker_id = u.user_id THEN b.booking_id END) as bookings_made,
        COUNT(DISTINCT CASE WHEN b.provider_id = u.user_id THEN b.booking_id END) as bookings_received,
        COUNT(DISTINCT r.review_id) as reviews_given,
        COUNT(DISTINCT r2.review_id) as reviews_received,
        AVG(r2.rating) as avg_rating_received,
        COUNT(DISTINCT f.favorite_id) as favorites_count,
        COUNT(DISTINCT m.message_id) as messages_sent,
        SUM(CASE WHEN b.provider_id = u.user_id THEN b.total_amount ELSE 0 END) as total_earnings
      FROM users u
      LEFT JOIN bookings b ON (u.user_id = b.seeker_id OR u.user_id = b.provider_id)
      LEFT JOIN reviews r ON u.user_id = r.reviewer_id
      LEFT JOIN reviews r2 ON u.user_id = r2.reviewee_id
      LEFT JOIN favorites f ON u.user_id = f.user_id
      LEFT JOIN messages m ON u.user_id = m.sender_id
      WHERE u.user_id = ?
      GROUP BY u.user_id
    `;
    
    const [stats] = await executeQuery(statsQuery, [userId]);
    
    // Get monthly activity for charts
    const activityQuery = `
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as activity_count
      FROM (
        SELECT created_at FROM bookings WHERE seeker_id = ? OR provider_id = ?
        UNION ALL
        SELECT created_at FROM reviews WHERE reviewer_id = ?
        UNION ALL
        SELECT created_at FROM messages WHERE sender_id = ?
      ) as activities
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY month
      ORDER BY month
    `;
    
    const monthlyActivity = await executeQuery(activityQuery, [userId, userId, userId, userId]);
    
    res.json({
      stats: stats || {},
      monthlyActivity
    });
    
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
});

// ========================================
// PROFILE CUSTOMIZATION ENDPOINTS
// ========================================

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for profile picture uploads
const profileStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads/profile-pictures');

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Generate unique filename: timestamp-userid-profilepic.ext
    const uniqueName = `${Date.now()}-${req.user?.userId || 'anonymous'}-profile${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const profileFileFilter = (req, file, cb) => {
  // Allow only image files
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP images are allowed!'), false);
  }
};

const profileUpload = multer({
  storage: profileStorage,
  fileFilter: profileFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1
  }
});

// POST /api/profile/upload-picture - Upload profile picture
router.post('/upload-picture', authenticateToken, profileUpload.single('profilePicture'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const userId = req.user.userId;
    const profilePictureUrl = `/uploads/profile-pictures/${req.file.filename}`;

    // First check if user has a profile record
    const existingProfile = await executeQuery(
      'SELECT profile_id FROM user_profiles WHERE user_id = ?',
      [userId]
    );

    if (existingProfile.length > 0) {
      // Update existing profile
      await executeQuery(
        'UPDATE user_profiles SET profile_picture = ? WHERE user_id = ?',
        [profilePictureUrl, userId]
      );
    } else {
      // Create new profile record with just the profile picture
      await executeQuery(
        'INSERT INTO user_profiles (user_id, profile_picture, first_name, last_name) VALUES (?, ?, ?, ?)',
        [userId, profilePictureUrl, 'User', 'Name']
      );
    }

    res.json({
      success: true,
      message: 'Profile picture uploaded successfully',
      profilePictureUrl: profilePictureUrl
    });

  } catch (error) {
    console.error('Profile picture upload error:', error);

    // Clean up uploaded file if database operation fails
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Error uploading profile picture',
      error: error.message
    });
  }
});

// PUT /api/profile/banner-color - Update banner color
router.put('/banner-color', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { bannerColor } = req.body;

    // Validate banner color format (should be hex color)
    const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
    if (!bannerColor || !hexColorRegex.test(bannerColor)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid banner color. Please provide a valid hex color (e.g., #3b82f6)'
      });
    }

    // First check if user has a profile record
    const existingProfile = await executeQuery(
      'SELECT profile_id FROM user_profiles WHERE user_id = ?',
      [userId]
    );

    if (existingProfile.length > 0) {
      // Update existing profile
      await executeQuery(
        'UPDATE user_profiles SET banner_color = ? WHERE user_id = ?',
        [bannerColor, userId]
      );
    } else {
      // Create new profile record with just the banner color
      await executeQuery(
        'INSERT INTO user_profiles (user_id, banner_color, first_name, last_name) VALUES (?, ?, ?, ?)',
        [userId, bannerColor, 'User', 'Name']
      );
    }

    res.json({
      success: true,
      message: 'Banner color updated successfully',
      bannerColor: bannerColor
    });

  } catch (error) {
    console.error('Banner color update error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating banner color',
      error: error.message
    });
  }
});

// DELETE /api/profile/remove-picture - Remove profile picture
router.delete('/remove-picture', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get current profile picture path
    const [profile] = await executeQuery(
      'SELECT profile_picture FROM user_profiles WHERE user_id = ?',
      [userId]
    );

    if (!profile || !profile.profile_picture) {
      return res.status(404).json({
        success: false,
        message: 'No profile picture found'
      });
    }

    // Remove from database
    await executeQuery(
      'UPDATE user_profiles SET profile_picture = NULL WHERE user_id = ?',
      [userId]
    );

    // Delete physical file
    const filePath = path.join(__dirname, '..', profile.profile_picture);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (fileError) {
      console.error('Error deleting physical file:', fileError);
      // Continue with success response even if file deletion fails
    }

    res.json({
      success: true,
      message: 'Profile picture removed successfully'
    });

  } catch (error) {
    console.error('Profile picture removal error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing profile picture',
      error: error.message
    });
  }
});

module.exports = router;