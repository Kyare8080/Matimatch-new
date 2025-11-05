// admin_auth.js - Admin authentication routes
const express = require('express');
const Admin = require('../models/Admin');
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// Admin Login Endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    // Get client info for logging
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Attempt login
    const admin = await Admin.login(email, password);
    
    // Generate JWT token
    const token = admin.generateJWT();

    // Log successful login with client info
    await Admin.logActivity(
      admin.admin_id, 
      'login', 
      null, 
      null, 
      `Admin logged in successfully from ${ipAddress}`,
      ipAddress,
      userAgent
    );

    res.json({
      success: true,
      message: 'Admin login successful',
      token: token,
      admin: admin.toJSON()
    });

  } catch (error) {
    console.error('Admin login error:', error.message);
    
    // Handle specific error types
    let statusCode = 500;
    let message = 'Login failed. Please try again.';
    
    if (error.message === 'Admin not found') {
      statusCode = 401;
      message = 'Invalid credentials';
    } else if (error.message === 'Invalid password') {
      statusCode = 401; 
      message = 'Invalid credentials';
    } else if (error.message === 'Admin account is deactivated') {
      statusCode = 403;
      message = 'Account is deactivated. Contact system administrator.';
    } else if (error.message.includes('temporarily locked')) {
      statusCode = 423;
      message = error.message;
    }
    
    res.status(statusCode).json({ 
      success: false,
      message: message 
    });
  }
});

// Admin Profile Endpoint  
router.get('/profile', authenticateAdmin, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.admin_id);
    
    if (!admin) {
      return res.status(404).json({ 
        success: false,
        message: 'Admin not found' 
      });
    }

    res.json({
      success: true,
      admin: admin.toJSON()
    });

  } catch (error) {
    console.error('Get admin profile error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to retrieve profile' 
    });
  }
});

// Update Admin Profile
router.put('/profile', authenticateAdmin, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.admin_id);
    
    if (!admin) {
      return res.status(404).json({ 
        success: false,
        message: 'Admin not found' 
      });
    }

    // Update profile
    const updatedAdmin = await admin.updateProfile(req.body);

    // Log profile update
    await Admin.logActivity(
      admin.admin_id,
      'user_update',
      'admin',
      admin.admin_id,
      'Updated admin profile'
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      admin: updatedAdmin.toJSON()
    });

  } catch (error) {
    console.error('Update admin profile error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to update profile' 
    });
  }
});

// Get All Admins (Super Admin only)
router.get('/list', authenticateAdmin, requirePermission('manage_admins'), async (req, res) => {
  try {
    const admins = await Admin.getAll();
    
    res.json({
      success: true,
      admins: admins.map(admin => admin.toJSON())
    });

  } catch (error) {
    console.error('Get admins list error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to retrieve admins list' 
    });
  }
});

// Create New Admin (Super Admin only)
router.post('/create', authenticateAdmin, requirePermission('manage_admins'), async (req, res) => {
  try {
    const adminData = {
      ...req.body,
      created_by: req.admin.admin_id
    };

    const newAdmin = await Admin.create(adminData);

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      admin: newAdmin.toJSON()
    });

  } catch (error) {
    console.error('Create admin error:', error);
    
    if (error.message === 'Admin with this email already exists') {
      res.status(400).json({ 
        success: false,
        message: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false,
        message: 'Failed to create admin' 
      });
    }
  }
});

// Get Admin Activity Logs
router.get('/activity', authenticateAdmin, requirePermission('view_logs'), async (req, res) => {
  try {
    const { admin_id, limit } = req.query;
    const logs = await Admin.getActivityLogs(admin_id, limit ? parseInt(limit) : 50);

    res.json({
      success: true,
      logs: logs
    });

  } catch (error) {
    console.error('Get activity logs error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to retrieve activity logs' 
    });
  }
});

// Admin Logout
router.post('/logout', authenticateAdmin, async (req, res) => {
  try {
    // Log logout activity
    await Admin.logActivity(
      req.admin.admin_id,
      'logout',
      null,
      null,
      'Admin logged out'
    );

    res.json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Admin logout error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Logout failed' 
    });
  }
});

// Middleware to authenticate admin
async function authenticateAdmin(req, res, next) {
  try {
    console.log('🔐 Admin authentication middleware started');
    console.log('📡 Request URL:', req.url);
    console.log('🔑 Authorization header:', req.header('Authorization') ? 'Present' : 'Missing');

    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    console.log('🎫 Token extracted:', token.substring(0, 20) + '...');

    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';

    console.log('🔓 Verifying token...');
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ Token decoded:', { admin_id: decoded.admin_id, email: decoded.email, type: decoded.type });

    // Check if it's an admin token
    if (decoded.type !== 'admin') {
      console.log('❌ Invalid token type:', decoded.type);
      return res.status(401).json({
        success: false,
        message: 'Invalid token type'
      });
    }

    console.log('👤 Finding admin by ID:', decoded.admin_id);
    // Get admin details
    const admin = await Admin.findById(decoded.admin_id);
    console.log('📋 Admin found:', admin ? admin.email : 'null');

    if (!admin || !admin.is_active) {
      console.log('❌ Admin not found or inactive:', { found: !!admin, active: admin?.is_active });
      return res.status(401).json({
        success: false,
        message: 'Admin not found or inactive'
      });
    }

    console.log('✅ Admin authentication successful:', admin.email);
    req.admin = admin;
    next();

  } catch (error) {
    console.error('❌ Admin authentication error:', error.message);
    console.error('💥 Full error:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Authentication failed: ' + error.message
    });
  }
}

// Middleware to check admin permission
function requirePermission(permissionName) {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ 
        success: false,
        message: 'Authentication required' 
      });
    }

    // Super admin has all permissions
    if (req.admin.admin_role === 'super_admin') {
      return next();
    }

    // Check if admin has the required permission
    if (!req.admin.hasPermission(permissionName)) {
      return res.status(403).json({ 
        success: false,
        message: 'Insufficient permissions' 
      });
    }

    next();
  };
}

// =============================================
// USER MANAGEMENT ENDPOINTS
// =============================================

// Test endpoint to check database directly
router.get('/test-db-users', async (req, res) => {
  try {
    const { executeQuery } = require('../config/database');

    console.log('🔍 Testing database direct access...');

    // Get raw users data
    const users = await executeQuery('SELECT user_id, username, email, user_type, is_active, created_at FROM users LIMIT 5');
    console.log('✅ Raw users from database:', users);

    res.json({
      success: true,
      message: 'Database access test successful',
      users: users,
      count: users.length
    });

  } catch (error) {
    console.error('❌ Database test error:', error);
    res.status(500).json({
      success: false,
      message: 'Database test failed: ' + error.message
    });
  }
});

// GET all users with filtering by role (simplified working version)
router.get('/users', async (req, res) => {
  try {
    console.log('📅 Admin users endpoint reached');
    console.log('🔍 Query params:', req.query);

    const { executeQuery } = require('../config/database');

    // Query with user_profiles join to get actual names and ban information
    const usersQuery = `
      SELECT
        u.user_id,
        u.username,
        u.email,
        u.phone,
        u.user_type,
        u.is_verified,
        u.is_active,
        u.created_at,
        u.last_login,
        u.ban_until,
        u.ban_reason,
        u.banned_at,
        p.first_name,
        p.middle_name,
        p.last_name,
        p.address,
        p.barangay,
        p.birth_date
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      ORDER BY u.created_at DESC
      LIMIT 50
    `;

    console.log('🔍 Executing simplified query...');
    const users = await executeQuery(usersQuery);
    console.log('✅ Users query successful, found:', users.length, 'users');

    // Format users to match frontend expectations
    const formattedUsers = users.map(user => {
      // Construct full name from user_profiles data or fallback to username
      const nameParts = [user.first_name, user.middle_name, user.last_name].filter(Boolean);
      const fullName = nameParts.length > 0 ? nameParts.join(' ') : user.username;

      return {
        ...user,
        // Keep the actual profile data
        first_name: user.first_name || null,
        middle_name: user.middle_name || null,
        last_name: user.last_name || null,
        full_name: fullName,
        address: user.address || user.barangay || 'Not provided',
        email_verified: user.is_verified,
        status: user.is_active ? 'active' : 'suspended', // Map inactive users as suspended
        role: user.user_type // Map user_type to role for frontend
      };
    });

    console.log('📦 Sending response with', formattedUsers.length, 'users');
    res.json({
      success: true,
      data: formattedUsers,
      users: formattedUsers, // Also include as users array for compatibility
      pagination: {
        current_page: 1,
        total: users.length,
        total_pages: 1
      }
    });

  } catch (error) {
    console.error('❌ Get users error:', error.message);
    console.error('💥 Full error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve users: ' + error.message
    });
  }
});

// UPDATE user verification status
router.put('/users/:userId/verify', authenticateAdmin, requirePermission('verify_users'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { is_verified } = req.body;
    
    const { executeQuery } = require('../config/database');
    
    await executeQuery(
      'UPDATE users SET is_verified = ?, updated_at = NOW() WHERE user_id = ?',
      [is_verified ? 1 : 0, userId]
    );
    
    // Log admin activity
    await Admin.logActivity(
      req.admin.admin_id,
      'user_update',
      'user',
      userId,
      `${is_verified ? 'Verified' : 'Unverified'} user account`
    );
    
    res.json({
      success: true,
      message: `User ${is_verified ? 'verified' : 'unverified'} successfully`
    });
    
  } catch (error) {
    console.error('Update user verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user verification'
    });
  }
});

// GET user statistics by role
router.get('/users/stats', authenticateAdmin, requirePermission('view_users'), async (req, res) => {
  try {
    const { executeQuery } = require('../config/database');
    
    const statsQuery = `
      SELECT 
        user_type,
        COUNT(*) as total_count,
        SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified_count,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count,
        SUM(CASE WHEN last_login >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as active_last_30_days
      FROM users
      GROUP BY user_type
      ORDER BY total_count DESC
    `;
    
    const stats = await executeQuery(statsQuery);
    
    res.json({
      success: true,
      statistics: stats
    });
    
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user statistics'
    });
  }
});

// =============================================
// USER MANAGEMENT ACTIONS
// =============================================

// SUSPEND user with reason
router.put('/users/:userId/suspend', authenticateToken, async (req, res) => {
  try {
    console.log('⏸️ Suspend user endpoint called for user:', req.params.userId);
    const { userId } = req.params;
    const { reason } = req.body; // Get suspend reason from request body
    const { executeQuery } = require('../config/database');

    // Update user to suspended state (simplified - no reason/timestamp columns for now)
    const suspendReason = reason || 'No reason provided';

    await executeQuery(
      'UPDATE users SET is_active = FALSE WHERE user_id = ?',
      [userId]
    );

    // TODO: Add suspend_reason and suspended_at columns to users table for full functionality
    console.log('✅ User suspended successfully with reason:', suspendReason);
    res.json({
      success: true,
      message: `User suspended successfully. Reason: ${suspendReason}`
    });

  } catch (error) {
    console.error('❌ Suspend user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to suspend user: ' + error.message
    });
  }
});

// UNSUSPEND user (restore access)
router.put('/users/:userId/unsuspend', authenticateToken, async (req, res) => {
  try {
    console.log('🔄 Unsuspend user endpoint called for user:', req.params.userId);
    const { userId } = req.params;
    const { executeQuery } = require('../config/database');

    // Restore user access by setting is_active to TRUE
    await executeQuery(
      'UPDATE users SET is_active = TRUE WHERE user_id = ?',
      [userId]
    );

    console.log('✅ User unsuspended successfully');
    res.json({
      success: true,
      message: 'User unsuspended successfully. User can now log in again.'
    });

  } catch (error) {
    console.error('❌ Unsuspend user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unsuspend user: ' + error.message
    });
  }
});

// UNBAN user (restore full access)
router.put('/users/:userId/unban', authenticateToken, async (req, res) => {
  try {
    console.log('🔓 Unban user endpoint called for user:', req.params.userId);
    const { userId } = req.params;
    const { executeQuery } = require('../config/database');

    // Restore user access and clear ban information
    await executeQuery(
      'UPDATE users SET is_active = TRUE, ban_until = NULL, ban_reason = NULL, banned_at = NULL WHERE user_id = ?',
      [userId]
    );

    console.log('✅ User unbanned successfully');
    res.json({
      success: true,
      message: 'User unbanned successfully. Full access restored.'
    });

  } catch (error) {
    console.error('❌ Unban user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unban user: ' + error.message
    });
  }
});

// BAN user with duration support
router.put('/users/:userId/ban', authenticateToken, async (req, res) => {
  try {
    console.log('🚫 Ban user endpoint called for user:', req.params.userId);
    console.log('📦 Ban data received:', req.body);

    const { userId } = req.params;
    const { banType, banUntil, banReason } = req.body;
    const { executeQuery } = require('../config/database');

    // Convert ISO datetime to MySQL format if banUntil exists
    const mysqlBanUntil = banUntil ? new Date(banUntil).toISOString().slice(0, 19).replace('T', ' ') : null;

    // Update user to banned state with ban information stored in new columns
    await executeQuery(
      'UPDATE users SET is_active = FALSE, ban_until = ?, ban_reason = ?, banned_at = NOW() WHERE user_id = ?',
      [mysqlBanUntil, banReason, userId]
    );

    // Log the ban action with details
    let banMessage = 'User banned successfully';
    if (banUntil) {
      const banEndDate = new Date(banUntil);
      banMessage += ` until ${banEndDate.toLocaleDateString()}`;
    } else {
      banMessage += ' permanently';
    }

    if (banReason) {
      banMessage += `. Reason: ${banReason}`;
    }

    console.log('✅ User banned successfully:', banMessage);
    console.log('📅 Ban details:', {
      userId,
      banType,
      banUntil,
      banReason,
      banEndDate: banUntil ? new Date(banUntil).toLocaleDateString() : 'Permanent'
    });

    res.json({
      success: true,
      message: banMessage,
      banDetails: {
        banType,
        banUntil,
        banReason,
        bannedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Ban user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to ban user: ' + error.message
    });
  }
});

// DELETE user
router.delete('/users/:userId', authenticateToken, async (req, res) => {
  try {
    console.log('🗑️ Delete user endpoint called for user:', req.params.userId);
    const { userId } = req.params;
    const { executeQuery } = require('../config/database');

    // Hard delete - remove from both user_profiles and users tables
    console.log('🗑️ Starting hard delete process...');

    // First delete from user_profiles table (if it exists)
    try {
      await executeQuery(
        'DELETE FROM user_profiles WHERE user_id = ?',
        [userId]
      );
      console.log('✅ Deleted from user_profiles table');
    } catch (profileError) {
      console.log('⚠️ No user_profiles record found or table doesn\'t exist:', profileError.message);
    }

    // Then delete from users table
    await executeQuery(
      'DELETE FROM users WHERE user_id = ?',
      [userId]
    );
    console.log('✅ Deleted from users table');

    // Log admin activity (temporarily disabled for regular user auth)
    // await Admin.logActivity(
    //   req.user.user_id,
    //   'user_delete',
    //   'user',
    //   userId,
    //   'User account permanently deleted (hard delete)'
    // );

    console.log('✅ User permanently deleted successfully');
    res.json({
      success: true,
      message: 'User permanently deleted successfully'
    });

  } catch (error) {
    console.error('❌ Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user: ' + error.message
    });
  }
});

// =============================================
// BAN MONITORING ENDPOINT
// =============================================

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
          u.is_verified as verification_status,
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
          u.is_verified as verification_status,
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

// Export middleware for use in other routes
router.authenticateAdmin = authenticateAdmin;
router.requirePermission = requirePermission;

module.exports = router;