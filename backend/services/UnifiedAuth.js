// UnifiedAuth.js - Unified authentication service for both users and admins
const User = require('../models/User');
const Admin = require('../models/Admin');

class UnifiedAuth {
  /**
   * Unified login that checks both users and admin_users tables
   * @param {string} email - Email address
   * @param {string} password - Password
   * @param {string} ipAddress - Client IP address (optional)
   * @param {string} userAgent - Client user agent (optional)
   * @returns {Object} - Login result with user/admin data and account type
   */
  static async login(email, password, ipAddress = null, userAgent = null) {
    const result = {
      success: false,
      account_type: null,
      user: null,
      token: null,
      message: ''
    };

    try {
      // PRIORITIZE ADMIN TABLE FIRST to avoid conflicts
      // First, try to login as admin
      console.log('🔍 Checking admin_users table for:', email);

      try {
        const admin = await Admin.login(email, password);
        if (admin) {
          console.log('✅ Found in admin_users table - logging in as admin');
          result.success = true;
          result.account_type = 'admin';
          result.user = admin.toJSON();
          result.token = admin.generateJWT();
          result.message = 'Admin login successful';

          // Log admin login activity with client info
          await Admin.logActivity(
            admin.admin_id,
            'login',
            null,
            null,
            `Unified login successful from ${ipAddress || 'unknown IP'}`,
            ipAddress,
            userAgent
          );

          return result;
        }
      } catch (adminError) {
        console.log('❌ Admin table login failed:', adminError.message);

        // If it's not a "user not found" error, it might be invalid password
        // Continue to check users table anyway
        if (!adminError.message.includes('Admin not found')) {
          // Store the error but continue checking users table
          console.log('🔄 Continuing to check users table...');
        }
      }

      // If admin login failed, try regular user login
      console.log('🔍 Checking users table for:', email);

      let lastUserError = null;
      try {
        const user = await User.login(email, password);
        if (user) {
          console.log('✅ Found in users table - logging in as user');
          result.success = true;
          result.account_type = 'user';
          result.user = user.toJSON();
          result.token = user.generateJWT();
          result.message = 'User login successful';
          return result;
        }
      } catch (userError) {
        console.log('❌ Users table login failed:', userError.message);
        lastUserError = userError;
      }

      // If both failed, check if we have a specific ban message to pass through
      if (lastUserError && lastUserError.message.includes('You are currently banned')) {
        result.message = lastUserError.message;
        return result;
      }

      // Otherwise return generic error (don't reveal which table was checked)
      result.message = 'Invalid credentials';
      return result;

    } catch (error) {
      console.error('🚨 Unified login error:', error);
      result.message = 'Login failed. Please try again.';
      return result;
    }
  }

  /**
   * Verify JWT token and determine account type
   * @param {string} token - JWT token
   * @returns {Object} - Verification result with user data and account type
   */
  static verifyToken(token) {
    try {
      // Try User token verification first
      const userDecoded = User.verifyJWT(token);
      if (userDecoded && userDecoded.user_id && !userDecoded.admin_id) {
        return {
          valid: true,
          account_type: 'user',
          user: userDecoded
        };
      }

      // Try Admin token verification
      const jwt = require('jsonwebtoken');
      const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
      const adminDecoded = jwt.verify(token, JWT_SECRET);
      
      if (adminDecoded && adminDecoded.type === 'admin') {
        return {
          valid: true,
          account_type: 'admin',
          user: adminDecoded
        };
      }

      return { valid: false, message: 'Invalid token' };
    } catch (error) {
      return { valid: false, message: 'Invalid or expired token' };
    }
  }

  /**
   * Get user/admin by ID and account type
   * @param {number} userId - User or Admin ID
   * @param {string} accountType - 'user' or 'admin'
   * @returns {Object} - User or Admin object
   */
  static async getUserById(userId, accountType) {
    try {
      if (accountType === 'admin') {
        return await Admin.findById(userId);
      } else {
        return await User.findById(userId);
      }
    } catch (error) {
      console.error('Get user by ID error:', error);
      return null;
    }
  }
}

module.exports = UnifiedAuth;