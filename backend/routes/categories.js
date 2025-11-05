const express = require('express');
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.get('/categories', authenticateToken, async (req, res) => {
  try {
    // Get categories
    const categoriesQuery = `
      SELECT
        sc.category_id,
        sc.category_name,
        sc.description,
        sc.color_code,
        sc.is_featured,
        sc.sort_order,
        sc.is_active,
        sc.created_at,
        sc.updated_at,
        COUNT(ssc.subcategory_id) as subcategory_count
      FROM service_categories sc
      LEFT JOIN service_subcategories ssc ON sc.category_id = ssc.category_id AND ssc.is_active = TRUE
      WHERE sc.is_active = TRUE
      GROUP BY sc.category_id
      ORDER BY sc.sort_order ASC, sc.category_name ASC
    `;

    const categories = await executeQuery(categoriesQuery);

    // Get all subcategories
    const subcategoriesQuery = `
      SELECT
        ssc.subcategory_id,
        ssc.category_id,
        ssc.subcategory_name,
        ssc.description,
        ssc.base_price_hourly,
        ssc.base_price_per_service,
        ssc.base_price_daily,
        ssc.min_price,
        ssc.max_price,
        ssc.pricing_unit,
        ssc.estimated_duration_hours,
        ssc.skill_level,
        ssc.sort_order,
        ssc.is_active,
        ssc.created_at,
        ssc.updated_at
      FROM service_subcategories ssc
      WHERE ssc.is_active = TRUE
      ORDER BY ssc.sort_order ASC, ssc.subcategory_name ASC
    `;

    const subcategories = await executeQuery(subcategoriesQuery);

    res.json({
      success: true,
      categories: categories,
      subcategories: subcategories,
      data: categories // Keep legacy format for backward compatibility
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
});

router.get('/categories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        sc.category_id,
        sc.category_name,
        sc.description,
        sc.color_code,
        sc.is_featured,
        sc.sort_order,
        sc.is_active,
        sc.created_at,
        sc.updated_at,
        COUNT(ssc.subcategory_id) as subcategory_count
      FROM service_categories sc
      LEFT JOIN service_subcategories ssc ON sc.category_id = ssc.category_id
      WHERE sc.category_id = ?
      GROUP BY sc.category_id
    `;
    
    const [category] = await executeQuery(query, [id]);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.json({
      success: true,
      data: category
    });
  } catch (error) {
    console.error('Error fetching category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category',
      error: error.message
    });
  }
});

router.get('/categories/:id/subcategories', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        ssc.subcategory_id,
        ssc.subcategory_name,
        ssc.description,
        ssc.base_price_hourly,
        ssc.base_price_per_service,
        ssc.base_price_daily,
        ssc.min_price,
        ssc.max_price,
        ssc.pricing_unit,
        ssc.estimated_duration_hours,
        ssc.skill_level,
        ssc.sort_order,
        ssc.is_active,
        ssc.created_at,
        ssc.updated_at
      FROM service_subcategories ssc
      WHERE ssc.category_id = ?
      ORDER BY ssc.subcategory_name ASC
    `;
    
    const subcategories = await executeQuery(query, [id]);
    res.json({
      success: true,
      data: subcategories
    });
  } catch (error) {
    console.error('Error fetching subcategories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subcategories',
      error: error.message
    });
  }
});

router.post('/categories', authenticateToken, async (req, res) => {
  try {
    const { category_name, description, color_code, is_featured = false, sort_order = 0 } = req.body;
    
    if (!category_name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }

    const query = `
      INSERT INTO service_categories (category_name, description, color_code, is_featured, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, TRUE)
    `;
    
    const result = await executeQuery(query, [category_name, description, color_code, is_featured, sort_order]);
    
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: {
        category_id: result.insertId,
        category_name,
        description,
        color_code,
        is_featured,
        sort_order
      }
    });
  } catch (error) {
    console.error('Error creating category:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({
        success: false,
        message: 'Category name already exists'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to create category',
        error: error.message
      });
    }
  }
});

router.put('/categories/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { category_name, description, color_code, is_featured, sort_order } = req.body;
    
    if (!category_name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }

    const query = `
      UPDATE service_categories 
      SET category_name = ?, description = ?, color_code = ?, is_featured = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
      WHERE category_id = ?
    `;
    
    const result = await executeQuery(query, [category_name, description, color_code, is_featured, sort_order, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Category updated successfully'
    });
  } catch (error) {
    console.error('Error updating category:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({
        success: false,
        message: 'Category name already exists'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to update category',
        error: error.message
      });
    }
  }
});

router.patch('/categories/:id/toggle', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      UPDATE service_categories 
      SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
      WHERE category_id = ?
    `;
    
    const result = await executeQuery(query, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    const [updatedCategory] = await executeQuery('SELECT is_active FROM service_categories WHERE category_id = ?', [id]);
    
    res.json({
      success: true,
      message: `Category ${updatedCategory.is_active ? 'activated' : 'deactivated'} successfully`,
      data: { is_active: updatedCategory.is_active }
    });
  } catch (error) {
    console.error('Error toggling category status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle category status',
      error: error.message
    });
  }
});

router.delete('/categories/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const subcategoryCount = await executeQuery(
      'SELECT COUNT(*) as count FROM service_subcategories WHERE category_id = ?',
      [id]
    );
    
    if (subcategoryCount[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category with existing subcategories. Please remove all subcategories first.'
      });
    }
    
    const query = 'DELETE FROM service_categories WHERE category_id = ?';
    const result = await executeQuery(query, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete category',
      error: error.message
    });
  }
});

router.patch('/subcategories/:id/toggle', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      UPDATE service_subcategories 
      SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
      WHERE subcategory_id = ?
    `;
    
    const result = await executeQuery(query, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }
    
    const [updatedSubcategory] = await executeQuery('SELECT is_active FROM service_subcategories WHERE subcategory_id = ?', [id]);
    
    res.json({
      success: true,
      message: `Subcategory ${updatedSubcategory.is_active ? 'activated' : 'deactivated'} successfully`,
      data: { is_active: updatedSubcategory.is_active }
    });
  } catch (error) {
    console.error('Error toggling subcategory status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle subcategory status',
      error: error.message
    });
  }
});

// Add new subcategory
router.post('/categories/:categoryId/subcategories', authenticateToken, async (req, res) => {
  try {
    const { categoryId } = req.params;
    const {
      subcategory_name,
      description,
      base_price_hourly,
      base_price_per_service,
      pricing_unit = 'per_service',
      estimated_duration_hours,
      skill_level = 'any',
      sort_order = 0
    } = req.body;

    if (!subcategory_name) {
      return res.status(400).json({
        success: false,
        message: 'Subcategory name is required'
      });
    }

    // Verify that the category exists
    const categoryCheck = await executeQuery(
      'SELECT category_id FROM service_categories WHERE category_id = ?',
      [categoryId]
    );

    if (categoryCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Clean and validate numeric data
    const cleanPriceHourly = base_price_hourly && base_price_hourly !== '' ? parseFloat(base_price_hourly) : null;
    const cleanPricePerService = base_price_per_service && base_price_per_service !== '' ? parseFloat(base_price_per_service) : null;

    // Validate estimated_duration_hours - database column is DECIMAL(4,2) so max is 99.99
    let cleanDuration = null;
    if (estimated_duration_hours && estimated_duration_hours !== '') {
      const duration = parseFloat(estimated_duration_hours);
      if (duration > 99.99) {
        return res.status(400).json({
          success: false,
          message: 'Estimated duration cannot exceed 99.99 hours'
        });
      }
      cleanDuration = duration;
    }

    const cleanSortOrder = sort_order || 0;

    const query = `
      INSERT INTO service_subcategories (
        category_id,
        subcategory_name,
        description,
        base_price_hourly,
        base_price_per_service,
        pricing_unit,
        estimated_duration_hours,
        skill_level,
        sort_order,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
    `;

    const cleanedData = [
      parseInt(categoryId),
      subcategory_name.trim(),
      description || null,
      cleanPriceHourly,
      cleanPricePerService,
      pricing_unit,
      cleanDuration,
      skill_level,
      cleanSortOrder
    ];

    console.log('Inserting subcategory with cleaned data:', cleanedData);
    const result = await executeQuery(query, cleanedData);

    res.status(201).json({
      success: true,
      message: 'Subcategory created successfully',
      data: {
        subcategory_id: result.insertId,
        category_id: parseInt(categoryId),
        subcategory_name,
        description,
        base_price_hourly: cleanPriceHourly,
        base_price_per_service: cleanPricePerService,
        pricing_unit,
        estimated_duration_hours: cleanDuration,
        skill_level,
        sort_order: cleanSortOrder
      }
    });
  } catch (error) {
    console.error('Error creating subcategory:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      errno: error.errno,
      sql: error.sql
    });

    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({
        success: false,
        message: 'A subcategory with this name already exists in this category'
      });
    } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to create subcategory',
        error: error.message
      });
    }
  }
});

// Update subcategory
router.put('/subcategories/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      subcategory_name, 
      description, 
      base_price_hourly,
      base_price_per_service,
      pricing_unit,
      estimated_duration_hours,
      skill_level,
      sort_order 
    } = req.body;
    
    if (!subcategory_name) {
      return res.status(400).json({
        success: false,
        message: 'Subcategory name is required'
      });
    }

    const query = `
      UPDATE service_subcategories 
      SET subcategory_name = ?, description = ?, base_price_hourly = ?, 
          base_price_per_service = ?, pricing_unit = ?, estimated_duration_hours = ?, 
          skill_level = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
      WHERE subcategory_id = ?
    `;
    
    const result = await executeQuery(query, [
      subcategory_name, description, base_price_hourly, base_price_per_service,
      pricing_unit, estimated_duration_hours, skill_level, sort_order, id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Subcategory updated successfully'
    });
  } catch (error) {
    console.error('Error updating subcategory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update subcategory',
      error: error.message
    });
  }
});

// Delete subcategory
router.delete('/subcategories/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = 'DELETE FROM service_subcategories WHERE subcategory_id = ?';
    const result = await executeQuery(query, [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Subcategory deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting subcategory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete subcategory',
      error: error.message
    });
  }
});

// Get single subcategory details
router.get('/subcategories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        ssc.subcategory_id,
        ssc.category_id,
        ssc.subcategory_name,
        ssc.description,
        ssc.base_price_hourly,
        ssc.base_price_per_service,
        ssc.base_price_daily,
        ssc.pricing_unit,
        ssc.estimated_duration_hours,
        ssc.skill_level,
        ssc.sort_order,
        ssc.is_active,
        ssc.created_at,
        ssc.updated_at,
        sc.category_name
      FROM service_subcategories ssc
      JOIN service_categories sc ON ssc.category_id = sc.category_id
      WHERE ssc.subcategory_id = ?
    `;
    
    const [subcategory] = await executeQuery(query, [id]);
    if (!subcategory) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found'
      });
    }
    
    res.json({
      success: true,
      data: subcategory
    });
  } catch (error) {
    console.error('Error fetching subcategory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subcategory',
      error: error.message
    });
  }
});

module.exports = router;