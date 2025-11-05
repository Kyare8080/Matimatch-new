// routes/servicePreferences.js - User Service Preferences Management API
const express = require('express');
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/service-preferences - Get user's service preferences
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT
        usp.preference_id,
        usp.category_id,
        usp.subcategory_id,
        usp.is_active,
        usp.created_at,
        sc.category_name,
        ss.subcategory_name
      FROM user_service_preferences usp
      JOIN service_categories sc ON usp.category_id = sc.category_id
      JOIN service_subcategories ss ON usp.subcategory_id = ss.subcategory_id
      WHERE usp.user_id = ? AND usp.is_active = TRUE
      ORDER BY sc.category_name, ss.subcategory_name
    `;

    const preferences = await executeQuery(query, [userId]);

    // Format the response to group by categories
    const formattedPreferences = {};
    preferences.forEach(pref => {
      if (!formattedPreferences[pref.category_name]) {
        formattedPreferences[pref.category_name] = {
          category_id: pref.category_id,
          category_name: pref.category_name,
          subcategories: []
        };
      }

      formattedPreferences[pref.category_name].subcategories.push({
        subcategory_id: pref.subcategory_id,
        subcategory_name: pref.subcategory_name,
        preference_id: pref.preference_id,
        created_at: pref.created_at
      });
    });

    // Convert to array format
    const categories = Object.values(formattedPreferences);

    res.json({
      success: true,
      data: {
        categories: categories,
        total_preferences: preferences.length
      }
    });

  } catch (error) {
    console.error('Get service preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service preferences'
    });
  }
});

// POST /api/service-preferences - Add new service preference
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category_id, subcategory_id } = req.body;

    if (!category_id || !subcategory_id) {
      return res.status(400).json({
        success: false,
        message: 'Category ID and Subcategory ID are required'
      });
    }

    // Check if preference already exists
    const existingQuery = `
      SELECT preference_id, is_active
      FROM user_service_preferences
      WHERE user_id = ? AND subcategory_id = ?
    `;

    const [existing] = await executeQuery(existingQuery, [userId, subcategory_id]);

    if (existing) {
      if (existing.is_active) {
        return res.status(409).json({
          success: false,
          message: 'Preference already exists'
        });
      } else {
        // Reactivate existing preference
        await executeQuery(
          'UPDATE user_service_preferences SET is_active = TRUE, updated_at = NOW() WHERE preference_id = ?',
          [existing.preference_id]
        );

        return res.json({
          success: true,
          message: 'Preference reactivated successfully',
          preference_id: existing.preference_id
        });
      }
    }

    // Insert new preference
    const insertQuery = `
      INSERT INTO user_service_preferences (user_id, category_id, subcategory_id)
      VALUES (?, ?, ?)
    `;

    const result = await executeQuery(insertQuery, [userId, category_id, subcategory_id]);

    res.status(201).json({
      success: true,
      message: 'Service preference added successfully',
      preference_id: result.insertId
    });

  } catch (error) {
    console.error('Add service preference error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({
        success: false,
        message: 'Preference already exists'
      });
    } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      res.status(400).json({
        success: false,
        message: 'Invalid category or subcategory ID'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error adding service preference'
      });
    }
  }
});

// DELETE /api/service-preferences/:subcategoryId - Remove service preference
router.delete('/:subcategoryId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { subcategoryId } = req.params;

    if (!subcategoryId) {
      return res.status(400).json({
        success: false,
        message: 'Subcategory ID is required'
      });
    }

    // Soft delete - set is_active to false
    const updateQuery = `
      UPDATE user_service_preferences
      SET is_active = FALSE, updated_at = NOW()
      WHERE user_id = ? AND subcategory_id = ? AND is_active = TRUE
    `;

    const result = await executeQuery(updateQuery, [userId, subcategoryId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Preference not found or already removed'
      });
    }

    res.json({
      success: true,
      message: 'Service preference removed successfully'
    });

  } catch (error) {
    console.error('Remove service preference error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing service preference'
    });
  }
});

// PUT /api/service-preferences/bulk - Bulk update user preferences
router.put('/bulk', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { subcategories } = req.body;

    if (!Array.isArray(subcategories)) {
      return res.status(400).json({
        success: false,
        message: 'Subcategories must be an array'
      });
    }

    const queries = [];

    // First, deactivate all current preferences for this user
    queries.push({
      query: 'UPDATE user_service_preferences SET is_active = FALSE, updated_at = NOW() WHERE user_id = ?',
      params: [userId]
    });

    // Then, add/reactivate the new preferences
    for (const subcategory of subcategories) {
      const { category_id, subcategory_id } = subcategory;

      if (!category_id || !subcategory_id) {
        continue; // Skip invalid entries
      }

      // Insert or update preference
      queries.push({
        query: `
          INSERT INTO user_service_preferences (user_id, category_id, subcategory_id, is_active)
          VALUES (?, ?, ?, TRUE)
          ON DUPLICATE KEY UPDATE is_active = TRUE, updated_at = NOW()
        `,
        params: [userId, category_id, subcategory_id]
      });
    }

    await executeTransaction(queries);

    res.json({
      success: true,
      message: 'Service preferences updated successfully',
      updated_count: subcategories.length
    });

  } catch (error) {
    console.error('Bulk update service preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating service preferences'
    });
  }
});

// GET /api/service-preferences/check/:subcategoryId - Check if user has specific preference
router.get('/check/:subcategoryId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { subcategoryId } = req.params;

    const query = `
      SELECT COUNT(*) as has_preference
      FROM user_service_preferences
      WHERE user_id = ? AND subcategory_id = ? AND is_active = TRUE
    `;

    const [result] = await executeQuery(query, [userId, subcategoryId]);

    res.json({
      success: true,
      has_preference: result.has_preference > 0
    });

  } catch (error) {
    console.error('Check service preference error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking service preference'
    });
  }
});

module.exports = router;