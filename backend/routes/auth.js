// auth.js - Unified Authentication routes for MatiMatch (Users + Admins)
const express = require('express');
const User = require('../models/User');
const UnifiedAuth = require('../services/UnifiedAuth');
const { executeQuery } = require('../config/database');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';

// Helper function to create welcome notification based on user type
const createWelcomeNotification = async (userId, userType) => {
  try {
    let title, message;

    if (userType === 'service_provider') {
      title = 'Welcome to MatiMatch - Service Provider!';
      message = 'Welcome to MatiMatch! Start by creating your first service listing to connect with clients in Mati City. Complete your profile to increase your visibility and trustworthiness.';
    } else if (userType === 'service_seeker') {
      title = 'Welcome to MatiMatch - Service Seeker!';
      message = 'Welcome to MatiMatch! Discover amazing services in Mati City. Browse our categories, read reviews, and connect with trusted service providers in your area.';
    } else {
      return; // Skip for other user types
    }

    await executeQuery(`
      INSERT INTO notifications (
        user_id, type, title, message,
        related_type, related_id, is_read, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `, [
      userId,
      'system',
      title,
      message,
      'user',
      userId,
      false
    ]);

    console.log(`🎉 Welcome notification created for ${userType} user ID: ${userId}`);
  } catch (error) {
    console.error('❌ Error creating welcome notification:', error);
  }
};

// REGISTRATION ENDPOINT
router.post('/register', async (req, res) => {
  try {
    const user = await User.create(req.body);
    const token = user.generateJWT();

    // Create welcome notification based on user type
    await createWelcomeNotification(user.user_id, user.user_type);

    res.status(201).json({
      message: 'Registration successful',
      token: token,
      user: user.toJSON()
    });

  } catch (error) {
    console.error('Registration error:', error);

    if (error.message === 'User with this email already exists') {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Registration failed. Please try again.' });
    }
  }
});

// UNIFIED LOGIN ENDPOINT (Users + Admins)
router.post('/login', async (req, res) => {
  const { email, password, remember_me } = req.body;

  // Get client info for logging
  const ipAddress = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('User-Agent');

  // Debug logging
  console.log('🔐 Unified login attempt:', {
    email: email ? email.substring(0, 10) + '...' : null,
    passwordProvided: !!password,
    passwordLength: password ? password.length : 0,
    ipAddress: ipAddress
  });

  if (!email) {
    console.log('❌ Missing email');
    return res.status(400).json({ message: 'Email is required' });
  }

  if (!password) {
    console.log('❌ Missing password');
    return res.status(400).json({ message: 'Password is required' });
  }

  try {
    // Use unified authentication service
    const result = await UnifiedAuth.login(email, password, ipAddress, userAgent);

    if (!result.success) {
      console.log('❌ Unified authentication failed for:', email);

      // Check if it's a ban message to return proper status code
      if (result.message && result.message.includes('You are currently banned')) {
        console.log('🚫 User is banned, returning 403 Forbidden');
        return res.status(403).json({
          message: result.message,
          banned: true
        });
      }

      return res.status(401).json({ message: result.message });
    }

    console.log(`✅ Unified login successful for: ${email} (${result.account_type})`);

    // Adjust token expiry based on remember_me and account type
    let finalToken = result.token;
    if (remember_me && result.account_type === 'user') {
      // For regular users, regenerate token with longer expiry if remember_me is true
      finalToken = result.user.generateJWT ? result.user.generateJWT(true) : result.token;
    }

    res.json({
      success: true,
      message: result.message,
      account_type: result.account_type,
      token: finalToken,
      user: result.user
    });

  } catch (error) {
    console.error('Unified login error:', error);
    res.status(500).json({ message: 'Login failed. Please try again.' });
  }
});

// UNIFIED MIDDLEWARE TO VERIFY JWT TOKEN (Users + Admins)
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    // Use unified token verification
    const result = UnifiedAuth.verifyToken(token);
    
    if (!result.valid) {
      return res.status(403).json({ message: result.message || 'Invalid or expired token' });
    }

    // Set user data with account type info
    req.user = {
      ...result.user,
      account_type: result.account_type,
      userId: result.user.user_id || result.user.admin_id, // For compatibility
      user_id: result.user.user_id || result.user.admin_id
    };
    
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

// GET USER/ADMIN PROFILE (Protected route - Unified)
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id || req.user.admin_id;
    const accountType = req.user.account_type;
    
    const userOrAdmin = await UnifiedAuth.getUserById(userId, accountType);

    if (!userOrAdmin) {
      return res.status(404).json({ 
        success: false,
        message: `${accountType === 'admin' ? 'Admin' : 'User'} not found` 
      });
    }

    res.json({ 
      success: true,
      account_type: accountType,
      user: userOrAdmin.toJSON() 
    });

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch profile' 
    });
  }
});

// UPDATE USER/ADMIN PROFILE (Protected route - Unified)
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id || req.user.admin_id;
    const accountType = req.user.account_type;
    
    const userOrAdmin = await UnifiedAuth.getUserById(userId, accountType);

    if (!userOrAdmin) {
      return res.status(404).json({ 
        success: false,
        message: `${accountType === 'admin' ? 'Admin' : 'User'} not found` 
      });
    }

    await userOrAdmin.updateProfile(req.body);
    res.json({ 
      success: true,
      message: `${accountType === 'admin' ? 'Admin' : 'User'} profile updated successfully`,
      account_type: accountType,
      user: userOrAdmin.toJSON()
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to update profile' 
    });
  }
});

// CHANGE PASSWORD (Protected route - Users only for now)
router.put('/change-password', authenticateToken, async (req, res) => {
  const { current_password, new_password } = req.body;

  try {
    // Only allow regular users to change password through this endpoint
    if (req.user.account_type === 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'Admins should use admin panel for password changes' 
      });
    }

    const user = await User.findById(req.user.user_id);

    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    await user.changePassword(current_password, new_password);
    res.json({ 
      success: true,
      message: 'Password changed successfully' 
    });

  } catch (error) {
    console.error('Password change error:', error);
    
    if (error.message === 'Current password is incorrect') {
      res.status(400).json({ 
        success: false,
        message: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false,
        message: 'Failed to change password' 
      });
    }
  }
});

// LOGOUT ENDPOINT
router.post('/logout', authenticateToken, (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

// CHECK TOKEN VALIDITY (Unified)
router.get('/verify-token', authenticateToken, (req, res) => {
  res.json({ 
    success: true,
    valid: true,
    account_type: req.user.account_type,
    user: {
      user_id: req.user.user_id || req.user.admin_id,
      admin_id: req.user.admin_id,
      email: req.user.email,
      user_type: req.user.user_type,
      admin_role: req.user.admin_role,
      account_type: req.user.account_type
    }
  });
});

module.exports = router;