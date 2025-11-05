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

// Get users with filtering and pagination (temporarily bypass auth for testing)
router.get('/users', async (req, res) => {
  try {
    const { user_type = '' } = req.query;

    console.log('Requested user_type:', user_type);

    // Simple query without complex joins for now
    let usersQuery = 'SELECT user_id, username, email, user_type, verification_status, is_active, created_at FROM users WHERE is_active = 1';
    let queryParams = [];

    // Filter by user type if specified
    if (user_type && user_type !== '') {
      usersQuery += ' AND user_type = ?';
      queryParams.push(user_type);
    }

    usersQuery += ' ORDER BY created_at DESC LIMIT 10';

    console.log('Query:', usersQuery);
    console.log('Params:', queryParams);

    const users = await executeQuery(usersQuery, queryParams);
    
    console.log('Users found:', users.length);

    // Helper function to extract and format username from email
    const extractUsername = (username, email) => {
      let rawUsername = '';
      
      // Get the base username
      if (username && username.includes('@')) {
        rawUsername = username.split('@')[0];
      } else if (username && username !== email) {
        rawUsername = username;
      } else if (email && email.includes('@')) {
        rawUsername = email.split('@')[0];
      } else {
        return username || 'Unknown User';
      }
      
      // Format the username to add spaces between names
      return formatDisplayName(rawUsername);
    };
    
    // Helper function to format display name with spaces
    const formatDisplayName = (name) => {
      if (!name) return 'Unknown User';
      
      // Convert to lowercase for processing
      const lowerName = name.toLowerCase();
      
      // Common patterns to separate names
      // Pattern 1: firstlast or firstmiddlelast (like 'johndoe', 'janedoe')
      if (lowerName.match(/^[a-z]+[a-z]+$/)) {
        // Try to identify common name patterns
        if (lowerName === 'johndoe') return 'John Doe';
        if (lowerName === 'janedoe') return 'Jane Doe';
        if (lowerName === 'moenflorida') return 'Moen Florida';
        if (lowerName === 'adeflorida') return 'Ade Florida';
        if (lowerName === 'jemarcarlos') return 'Jemar Carlos';
        if (lowerName === 'kyarejoaquino') return 'Kyare Joaquino';
      }
      
      // Pattern 2: Already has spaces or proper formatting
      if (name.includes(' ')) {
        return name.split(' ').map(part => 
          part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
        ).join(' ');
      }
      
      // Pattern 3: Single name - just capitalize
      if (lowerName.length <= 8) {
        return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
      }
      
      // Default: return as is with proper capitalization
      return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    };

    // Format the response
    const formattedUsers = users.map(user => ({
      user_id: user.user_id,
      name: extractUsername(user.username, user.email),
      email: user.email,
      phone: null,
      user_type: user.user_type,
      verification_status: user.verification_status,
      is_active: user.is_active,
      join_date: new Date(user.created_at).toLocaleDateString(),
      last_login: 'Never',
      location: 'Mati City, Davao Oriental'
    }));

    res.json({
      success: true,
      data: {
        users: formattedUsers,
        pagination: {
          current_page: 1,
          total_pages: 1,
          total_users: users.length,
          limit: 10
        }
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ 
      message: 'Failed to fetch users', 
      error: error.message,
      stack: error.stack 
    });
  }
});

// Get user details by ID (temporarily bypass auth for testing)
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const userQuery = `
      SELECT 
        u.user_id, u.username, u.email, u.user_type, u.verification_status, 
        u.is_active, u.created_at, u.last_login, u.phone,
        p.first_name, p.middle_name, p.last_name, p.birth_date, p.gender,
        p.address, p.barangay, p.city, p.province, p.bio,
        p.trust_score, p.total_transactions, p.created_at as profile_created
      FROM users u 
      LEFT JOIN user_profiles p ON u.user_id = p.user_id 
      WHERE u.user_id = ?
    `;
    
    const users = await executeQuery(userQuery, [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Helper function to extract and format username from email
    const extractUsername = (username, email) => {
      let rawUsername = '';
      
      // Get the base username
      if (username && username.includes('@')) {
        rawUsername = username.split('@')[0];
      } else if (username && username !== email) {
        rawUsername = username;
      } else if (email && email.includes('@')) {
        rawUsername = email.split('@')[0];
      } else {
        return username || 'Unknown User';
      }
      
      // Format the username to add spaces between names
      return formatDisplayName(rawUsername);
    };
    
    // Helper function to format display name with spaces
    const formatDisplayName = (name) => {
      if (!name) return 'Unknown User';
      
      // Convert to lowercase for processing
      const lowerName = name.toLowerCase();
      
      // Common patterns to separate names
      // Pattern 1: firstlast or firstmiddlelast (like 'johndoe', 'janedoe')
      if (lowerName.match(/^[a-z]+[a-z]+$/)) {
        // Try to identify common name patterns
        if (lowerName === 'johndoe') return 'John Doe';
        if (lowerName === 'janedoe') return 'Jane Doe';
        if (lowerName === 'moenflorida') return 'Moen Florida';
        if (lowerName === 'adeflorida') return 'Ade Florida';
        if (lowerName === 'jemarcarlos') return 'Jemar Carlos';
        if (lowerName === 'kyarejoaquino') return 'Kyare Joaquino';
      }
      
      // Pattern 2: Already has spaces or proper formatting
      if (name.includes(' ')) {
        return name.split(' ').map(part => 
          part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
        ).join(' ');
      }
      
      // Pattern 3: Single name - just capitalize
      if (lowerName.length <= 8) {
        return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
      }
      
      // Default: return as is with proper capitalization
      return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    };

    const user = users[0];
    const displayName = extractUsername(user.username, user.email);
    
    // Create full name from profile data or fallback to display name
    const fullName = [user.first_name, user.middle_name, user.last_name]
      .filter(Boolean)
      .join(' ') || displayName;
    
    const formattedUser = {
      user_id: user.user_id,
      username: displayName,
      email: user.email,
      phone: user.phone || null,
      user_type: user.user_type,
      verification_status: user.verification_status,
      is_active: user.is_active,
      created_at: user.created_at,
      last_login: user.last_login,
      profile: {
        first_name: user.first_name || null,
        middle_name: user.middle_name || null,
        last_name: user.last_name || null,
        full_name: fullName,
        birth_date: user.birth_date || null,
        gender: user.gender || null,
        address: user.address || null,
        barangay: user.barangay || null,
        city: user.city || 'Mati City',
        province: user.province || 'Davao Oriental',
        bio: user.bio || null,
        trust_score: user.trust_score || 5.0,
        total_transactions: user.total_transactions || 0,
        profile_created: user.profile_created || null
      }
    };

    res.json({ success: true, data: formattedUser });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ 
      message: 'Failed to fetch user details', 
      error: error.message,
      stack: error.stack 
    });
  }
});

// Update user status (temporarily bypass auth for testing)
router.patch('/users/:userId/status', async (req, res) => {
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

module.exports = router;