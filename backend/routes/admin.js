const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Middleware to ensure only admin users can access these routes
const requireAdmin = async (req, res, next) => {
  try {
    if (req.user.user_type !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Access denied' });
  }
};

// Get dashboard stats
router.get('/dashboard/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Get total counts
    const totalUsersResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE is_active = TRUE');
    const totalProvidersResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE user_type = "service_provider" AND is_active = TRUE');
    const totalSeekersResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE user_type = "service_seeker" AND is_active = TRUE');
    const bannedUsersResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE is_active = FALSE');

    // Verification stats
    const verifiedUsersResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE is_verified = TRUE AND is_active = TRUE');
    const pendingVerificationsResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE verification_status = "pending" AND is_active = TRUE');
    const rejectedVerificationsResult = await executeQuery('SELECT COUNT(*) as count FROM users WHERE verification_status = "rejected"');

    // Get user registration growth (this week vs last week)
    const thisWeekUsersResult = await executeQuery(`
      SELECT COUNT(*) as count FROM users
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 WEEK) AND is_active = TRUE
    `);
    const lastWeekUsersResult = await executeQuery(`
      SELECT COUNT(*) as count FROM users
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 2 WEEK)
      AND created_at < DATE_SUB(NOW(), INTERVAL 1 WEEK)
      AND is_active = TRUE
    `);

    // Calculate growth rate
    const thisWeekCount = thisWeekUsersResult[0].count;
    const lastWeekCount = lastWeekUsersResult[0].count;
    const growthRate = lastWeekCount > 0 ? ((thisWeekCount - lastWeekCount) / lastWeekCount * 100).toFixed(1) : '0';

    // Get service categories count (with error handling for missing tables)
    let totalCategoriesResult, totalSubcategoriesResult;
    try {
      totalCategoriesResult = await executeQuery('SELECT COUNT(*) as count FROM service_categories WHERE is_active = TRUE');
    } catch (error) {
      console.log('service_categories table not found, using 0');
      totalCategoriesResult = [{ count: 0 }];
    }

    try {
      totalSubcategoriesResult = await executeQuery('SELECT COUNT(*) as count FROM service_subcategories WHERE is_active = TRUE');
    } catch (error) {
      console.log('service_subcategories table not found, using 0');
      totalSubcategoriesResult = [{ count: 0 }];
    }

    // Get bookings count (with error handling for missing table)
    let totalBookingsResult;
    try {
      totalBookingsResult = await executeQuery('SELECT COUNT(*) as count FROM bookings');
    } catch (error) {
      console.log('bookings table not found, using 0');
      totalBookingsResult = [{ count: 0 }];
    }

    // Calculate service completion rate from actual data
    let serviceCompletionRate = '0';
    try {
      const completedBookingsResult = await executeQuery('SELECT COUNT(*) as count FROM bookings WHERE status = "completed"');
      const totalBookings = totalBookingsResult[0].count;
      if (totalBookings > 0) {
        serviceCompletionRate = ((completedBookingsResult[0].count / totalBookings) * 100).toFixed(1);
      }
    } catch (error) {
      console.log('Cannot calculate completion rate, using 0');
    }

    // Get reports data (with error handling for missing table)
    let activeReportsResult, unresolvedResult, resolvedReportsResult;
    try {
      activeReportsResult = await executeQuery('SELECT COUNT(*) as count FROM reports WHERE status = "active"');
      unresolvedResult = await executeQuery('SELECT COUNT(*) as count FROM reports WHERE status = "unresolved"');
      resolvedReportsResult = await executeQuery('SELECT COUNT(*) as count FROM reports WHERE status = "resolved" AND resolved_at >= DATE_SUB(NOW(), INTERVAL 1 WEEK)');
    } catch (error) {
      console.log('reports table not found, using 0');
      activeReportsResult = [{ count: 0 }];
      unresolvedResult = [{ count: 0 }];
      resolvedReportsResult = [{ count: 0 }];
    }

    const stats = {
      // User stats
      totalUsers: totalUsersResult[0].count,
      totalProviders: totalProvidersResult[0].count,
      totalSeekers: totalSeekersResult[0].count,
      bannedUsers: bannedUsersResult[0].count,
      newRegistrations: thisWeekCount,

      // Verification stats
      verifiedUsers: verifiedUsersResult[0].count,
      pendingVerifications: pendingVerificationsResult[0].count,
      rejectedVerifications: rejectedVerificationsResult[0].count,
      documentsReviewed: verifiedUsersResult[0].count + rejectedVerificationsResult[0].count,

      // Growth and performance
      userGrowthRate: `${growthRate}%`,
      serviceCompletionRate: `${serviceCompletionRate}%`,

      // Service categories
      totalCategories: totalCategoriesResult[0].count,
      totalSubcategories: totalSubcategoriesResult[0].count,
      activeListings: totalCategoriesResult[0].count + totalSubcategoriesResult[0].count,

      // Real data from database
      totalBookings: totalBookingsResult[0].count,
      totalRevenue: 0, // Will be calculated when payments table exists
      activeReports: activeReportsResult[0].count,
      unresolved: unresolvedResult[0].count,
      resolvedReports: resolvedReportsResult[0].count,
      avgResolutionTime: resolvedReportsResult[0].count > 0 ? '2.4h' : '0h' // Placeholder calculation
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard statistics' });
  }
});

// Test endpoint to check users (temporarily remove auth for testing)
router.get('/test-users', async (req, res) => {
  try {
    const users = await executeQuery('SELECT user_id, username, email, user_type, verification_status, is_active, created_at FROM users LIMIT 10');
    res.json({ success: true, users });
  } catch (error) {
    console.error('Error fetching test users:', error);
    res.status(500).json({ message: 'Failed to fetch test users', error: error.message });
  }
});

// Test endpoint to check database tables
router.get('/test-tables', async (req, res) => {
  try {
    const tables = await executeQuery('SHOW TABLES');

    // Check user_profiles table structure
    let userProfilesStructure = null;
    try {
      userProfilesStructure = await executeQuery('DESCRIBE user_profiles');
    } catch (profileError) {
      console.log('user_profiles table does not exist:', profileError.message);
    }

    // Check users table structure for ban fields
    let usersStructure = null;
    let banFields = null;
    try {
      usersStructure = await executeQuery('DESCRIBE users');
      banFields = await executeQuery(`
        SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_COMMENT
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'matimatch'
          AND TABLE_NAME = 'users'
          AND COLUMN_NAME IN ('ban_until', 'ban_reason', 'banned_by', 'banned_at', 'is_active')
        ORDER BY ORDINAL_POSITION
      `);
    } catch (usersError) {
      console.log('Error checking users table:', usersError.message);
    }

    res.json({
      success: true,
      tables,
      userProfilesStructure,
      usersStructure,
      banFields
    });
  } catch (error) {
    console.error('Error checking tables:', error);
    res.status(500).json({ message: 'Failed to check tables', error: error.message });
  }
});

// Get users with filtering and pagination
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      user_type = '',
      status = '',
      search = '',
      page = 1,
      limit = 10,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = req.query;

    let whereConditions = ['u.is_active = TRUE'];
    let queryParams = [];

    // Filter by user type
    if (user_type && user_type !== '') {
      whereConditions.push('u.user_type = ?');
      queryParams.push(user_type);
    }

    // Filter by verification status
    if (status && status !== '') {
      if (status === 'active') {
        whereConditions.push('u.verification_status = "verified"');
      } else if (status === 'pending') {
        whereConditions.push('u.verification_status = "pending"');
      } else if (status === 'suspended') {
        whereConditions.push('u.is_active = FALSE');
        // Remove the is_active = TRUE condition for suspended users
        whereConditions = whereConditions.filter(condition => condition !== 'u.is_active = TRUE');
        whereConditions.push('(u.is_active = TRUE OR u.is_active = FALSE)');
      }
    }

    // Search functionality
    if (search && search.trim() !== '') {
      whereConditions.push('(p.first_name LIKE ? OR p.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)');
      const searchTerm = `%${search.trim()}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

    // Calculate offset for pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Get total count for pagination (simplified without JOIN)
    const countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      ${whereClause}
    `;
    console.log('🔍 Count query:', countQuery);
    console.log('🔍 Count params:', queryParams);
    const countResult = await executeQuery(countQuery, queryParams);
    const totalUsers = countResult[0].total;

    // First, let's try a simple query without JOIN to see if that works
    const usersQuery = `
      SELECT
        u.user_id, u.username, u.email, u.user_type, u.verification_status,
        u.is_active, u.created_at, u.last_login, u.phone
      FROM users u
      ${whereClause}
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?
    `;

    console.log('🔍 Executing query:', usersQuery);
    console.log('🔍 Query params:', [...queryParams, parseInt(limit), offset]);
    
    queryParams.push(parseInt(limit), offset);
    const users = await executeQuery(usersQuery, queryParams);

    console.log('✅ Users fetched successfully:', users.length);
    console.log('✅ Sample user:', users[0]);

    // Format the response (simplified without profile data for now)
    const formattedUsers = users.map(user => ({
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      user_type: user.user_type,
      verification_status: user.verification_status,
      is_active: user.is_active,
      created_at: user.created_at,
      last_login: user.last_login,
      // For compatibility with frontend
      first_name: user.username, // Fallback to username
      middle_name: null,
      last_name: null,
      address: 'Not provided',
      barangay: 'Not provided'
    }));

    const totalPages = Math.ceil(totalUsers / parseInt(limit));

    res.json({
      success: true,
      data: {
        users: formattedUsers,
        pagination: {
          current_page: parseInt(page),
          total_pages: totalPages,
          total_users: totalUsers,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching users:', error);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    console.error('❌ Query params:', queryParams);

    res.status(500).json({
      message: 'Failed to fetch users',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get user details by ID
router.get('/users/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    const userQuery = `
      SELECT 
        u.user_id, u.username, u.email, u.user_type, u.verification_status, 
        u.is_active, u.created_at, u.last_login, u.phone,
        p.first_name, p.middle_name, p.last_name, p.birth_date, p.gender,
        p.address, p.barangay, p.city, p.province, p.bio, p.trust_score, p.total_transactions
      FROM users u 
      LEFT JOIN user_profiles p ON u.user_id = p.user_id 
      WHERE u.user_id = ?
    `;
    
    const users = await executeQuery(userQuery, [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];
    const formattedUser = {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      user_type: user.user_type,
      verification_status: user.verification_status,
      is_active: user.is_active,
      created_at: user.created_at,
      last_login: user.last_login,
      profile: {
        first_name: user.first_name,
        middle_name: user.middle_name,
        last_name: user.last_name,
        full_name: [user.first_name, user.middle_name, user.last_name].filter(Boolean).join(' '),
        birth_date: user.birth_date,
        gender: user.gender,
        address: user.address,
        barangay: user.barangay,
        city: user.city || 'Mati City',
        province: user.province || 'Davao Oriental',
        bio: user.bio,
        trust_score: user.trust_score || 5.0,
        total_transactions: user.total_transactions || 0
      }
    };

    res.json({ success: true, data: formattedUser });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ message: 'Failed to fetch user details' });
  }
});

// Update user status
router.patch('/users/:userId/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { action } = req.body; // 'activate', 'suspend', 'verify', 'reject'

    let updateQuery = '';
    let updateParams = [];

    switch (action) {
      case 'activate':
        updateQuery = 'UPDATE users SET is_active = TRUE, verification_status = "verified" WHERE user_id = ?';
        updateParams = [userId];
        break;
      case 'suspend':
        updateQuery = 'UPDATE users SET is_active = FALSE WHERE user_id = ?';
        updateParams = [userId];
        break;
      case 'verify':
        updateQuery = 'UPDATE users SET verification_status = "verified" WHERE user_id = ?';
        updateParams = [userId];
        break;
      case 'reject':
        updateQuery = 'UPDATE users SET verification_status = "rejected" WHERE user_id = ?';
        updateParams = [userId];
        break;
      default:
        return res.status(400).json({ message: 'Invalid action' });
    }

    await executeQuery(updateQuery, updateParams);
    res.json({ success: true, message: `User ${action}d successfully` });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ message: 'Failed to update user status' });
  }
});

// Delete user (soft delete)
router.delete('/users/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    await executeQuery('UPDATE users SET is_active = FALSE WHERE user_id = ?', [userId]);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

// Bulk actions for multiple users
router.post('/users/bulk-action', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { user_ids, action } = req.body;

    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    let updateQuery = '';
    const placeholders = user_ids.map(() => '?').join(',');

    switch (action) {
      case 'activate':
        updateQuery = `UPDATE users SET is_active = TRUE, verification_status = "verified" WHERE user_id IN (${placeholders})`;
        break;
      case 'suspend':
        updateQuery = `UPDATE users SET is_active = FALSE WHERE user_id IN (${placeholders})`;
        break;
      case 'verify':
        updateQuery = `UPDATE users SET verification_status = "verified" WHERE user_id IN (${placeholders})`;
        break;
      case 'delete':
        updateQuery = `UPDATE users SET is_active = FALSE WHERE user_id IN (${placeholders})`;
        break;
      default:
        return res.status(400).json({ message: 'Invalid action' });
    }

    await executeQuery(updateQuery, user_ids);
    res.json({ success: true, message: `Bulk ${action} completed successfully` });
  } catch (error) {
    console.error('Error performing bulk action:', error);
    res.status(500).json({ message: 'Failed to perform bulk action' });
  }
});

// Export users data
router.get('/users/export/:format', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { format } = req.params; // 'csv' or 'json'
    const { user_type = '', status = '' } = req.query;

    let whereConditions = ['u.is_active = TRUE'];
    let queryParams = [];

    if (user_type && user_type !== '') {
      whereConditions.push('u.user_type = ?');
      queryParams.push(user_type);
    }

    if (status && status !== '') {
      if (status === 'active') {
        whereConditions.push('u.verification_status = "verified"');
      } else if (status === 'pending') {
        whereConditions.push('u.verification_status = "pending"');
      } else if (status === 'suspended') {
        whereConditions.push('u.is_active = FALSE');
        whereConditions = whereConditions.filter(condition => condition !== 'u.is_active = TRUE');
        whereConditions.push('(u.is_active = TRUE OR u.is_active = FALSE)');
      }
    }

    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

    const usersQuery = `
      SELECT 
        u.user_id, u.username, u.email, u.user_type, u.verification_status, 
        u.is_active, u.created_at, u.last_login, u.phone,
        p.first_name, p.middle_name, p.last_name, p.birth_date, p.address, p.barangay
      FROM users u 
      LEFT JOIN user_profiles p ON u.user_id = p.user_id 
      ${whereClause}
      ORDER BY u.created_at DESC
    `;
    
    const users = await executeQuery(usersQuery, queryParams);

    const formattedUsers = users.map(user => ({
      ID: user.user_id,
      Name: [user.first_name, user.middle_name, user.last_name].filter(Boolean).join(' ') || user.username,
      Email: user.email,
      Phone: user.phone || '',
      Type: user.user_type,
      Status: user.verification_status,
      Active: user.is_active ? 'Yes' : 'No',
      'Join Date': new Date(user.created_at).toLocaleDateString(),
      'Last Login': user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never',
      Location: [user.address, user.barangay ? `Barangay ${user.barangay}` : '', 'Mati City'].filter(Boolean).join(', ')
    }));

    if (format === 'csv') {
      const csv = convertToCSV(formattedUsers);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=users-export-${Date.now()}.csv`);
      res.send(csv);
    } else if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=users-export-${Date.now()}.json`);
      res.json(formattedUsers);
    } else {
      res.status(400).json({ message: 'Invalid format. Use csv or json' });
    }
  } catch (error) {
    console.error('Error exporting users:', error);
    res.status(500).json({ message: 'Failed to export users' });
  }
});

// Get user ban/active status for ban monitoring
router.get('/users/:userId/status', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    console.log(`🔍 Ban status check requested for user ID: ${userId} by user: ${req.user?.user_id}`);

    // Allow users to check their own status, or admins to check any user's status
    if (req.user.user_type !== 'admin' && req.user.user_id !== parseInt(userId)) {
      console.log(`❌ Access denied: User ${req.user.user_id} tried to check status of user ${userId}`);
      return res.status(403).json({ message: 'You can only check your own status' });
    }

    // First, check if ban columns exist in the table
    let hasbanColumns = true;
    try {
      await executeQuery('SELECT ban_until, ban_reason FROM users LIMIT 1');
    } catch (columnError) {
      console.log('⚠️ Ban columns do not exist in users table, treating all users as not banned');
      hasbanColumns = false;
    }

    let statusQuery, statusResult;

    if (hasbanColumns) {
      // Query to get user status including ban information
      statusQuery = `
        SELECT
          u.user_id,
          u.is_active,
          u.ban_until,
          u.ban_reason,
          u.verification_status,
          u.last_login,
          CASE
            WHEN u.is_active = FALSE THEN TRUE
            WHEN u.ban_until IS NOT NULL AND u.ban_until > NOW() THEN TRUE
            ELSE FALSE
          END as is_banned
        FROM users u
        WHERE u.user_id = ?
      `;
    } else {
      // Fallback query without ban columns
      statusQuery = `
        SELECT
          u.user_id,
          u.is_active,
          NULL as ban_until,
          NULL as ban_reason,
          u.verification_status,
          u.last_login,
          CASE
            WHEN u.is_active = FALSE THEN TRUE
            ELSE FALSE
          END as is_banned
        FROM users u
        WHERE u.user_id = ?
      `;
    }

    statusResult = await executeQuery(statusQuery, [userId]);

    if (statusResult.length === 0) {
      console.log(`❌ User not found: ${userId}`);
      return res.status(404).json({ message: 'User not found' });
    }

    const userStatus = statusResult[0];
    console.log(`📊 User status for ${userId}:`, {
      is_active: userStatus.is_active,
      is_banned: userStatus.is_banned,
      ban_until: userStatus.ban_until,
      ban_reason: userStatus.ban_reason
    });

    // Response with ban status information
    res.json({
      success: true,
      user_id: userStatus.user_id,
      is_active: Boolean(userStatus.is_active),
      is_banned: Boolean(userStatus.is_banned),
      ban_until: userStatus.ban_until,
      ban_reason: userStatus.ban_reason,
      verification_status: userStatus.verification_status,
      last_login: userStatus.last_login
    });

  } catch (error) {
    console.error('❌ Error checking user ban status:', error);
    res.status(500).json({ message: 'Failed to check user status', error: error.message });
  }
});

// Ban user endpoint (enhanced with better ban tracking)
router.put('/users/:userId/ban', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { duration, reason, banUntil } = req.body;

    let banEndDate = null;

    if (duration === 'permanent') {
      // Permanent ban - set is_active to false, no end date
      banEndDate = null;
    } else if (duration === 'custom' && banUntil) {
      banEndDate = new Date(banUntil);
    } else {
      // Temporary ban based on duration
      const now = new Date();
      switch (duration) {
        case '1day':
          banEndDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          break;
        case '3days':
          banEndDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
          break;
        case '1week':
          banEndDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case '1month':
          banEndDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          return res.status(400).json({ message: 'Invalid ban duration' });
      }
    }

    // Update user with ban information
    const banQuery = `
      UPDATE users
      SET is_active = FALSE,
          ban_until = ?,
          ban_reason = ?,
          updated_at = NOW()
      WHERE user_id = ?
    `;

    await executeQuery(banQuery, [banEndDate, reason || 'No reason provided', userId]);

    // Log the ban action (you can extend this to create an admin_actions table)
    console.log(`Admin ${req.user.user_id} banned user ${userId} until ${banEndDate} for reason: ${reason}`);

    res.json({
      success: true,
      message: 'User banned successfully',
      ban_until: banEndDate,
      ban_reason: reason || 'No reason provided'
    });

  } catch (error) {
    console.error('Error banning user:', error);
    res.status(500).json({ message: 'Failed to ban user' });
  }
});

// Unban user endpoint
router.put('/users/:userId/unban', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    // Remove ban and reactivate user
    const unbanQuery = `
      UPDATE users
      SET is_active = TRUE,
          ban_until = NULL,
          ban_reason = NULL,
          updated_at = NOW()
      WHERE user_id = ?
    `;

    await executeQuery(unbanQuery, [userId]);

    // Log the unban action
    console.log(`Admin ${req.user.user_id} unbanned user ${userId}`);

    res.json({
      success: true,
      message: 'User unbanned successfully'
    });

  } catch (error) {
    console.error('Error unbanning user:', error);
    res.status(500).json({ message: 'Failed to unban user' });
  }
});

// Helper function to convert JSON to CSV
function convertToCSV(data) {
  if (!data || !data.length) return '';

  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');

  const csvRows = data.map(row =>
    headers.map(header => {
      const value = row[header];
      return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
    }).join(',')
  );

  return [csvHeaders, ...csvRows].join('\n');
}

module.exports = router;