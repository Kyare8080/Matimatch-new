// debug_users.js - Simple users endpoint without authentication for testing
const express = require('express');
const router = express.Router();

// Simple users endpoint - NO AUTHENTICATION for testing
router.get('/test-users', async (req, res) => {
  try {
    console.log('🧪 DEBUG: Simple test-users endpoint called');

    const { executeQuery } = require('../config/database');

    // Simple query - no complex joins or filters
    const simpleQuery = `
      SELECT
        user_id,
        username,
        email,
        phone,
        user_type,
        is_verified,
        is_active,
        created_at,
        last_login
      FROM users
      WHERE is_active = TRUE
      ORDER BY created_at DESC
      LIMIT 10
    `;

    console.log('🔍 Executing simple query...');
    const users = await executeQuery(simpleQuery);
    console.log('✅ Simple query successful:', users.length, 'users found');

    // Transform to match frontend expectations
    const transformedUsers = users.map(user => ({
      ...user,
      role: user.user_type || 'unknown',
      phone_number: user.phone || 'No phone',
      status: user.is_active ? 'active' : 'inactive',
      email_verified: user.is_verified,
      full_name: user.username || 'Unknown User',
      birth_date: new Date().toISOString(),
      address: 'Test Address'
    }));

    console.log('✅ Transformed users:', transformedUsers.length);

    res.json({
      success: true,
      users: transformedUsers,
      message: 'Simple test endpoint working'
    });

  } catch (error) {
    console.error('❌ Simple endpoint error:', error.message);
    console.error('📋 Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Simple test failed: ' + error.message,
      error: error.message
    });
  }
});

// Test with profiles join
router.get('/test-users-with-profiles', async (req, res) => {
  try {
    console.log('🧪 DEBUG: test-users-with-profiles endpoint called');

    const { executeQuery } = require('../config/database');

    // Query with profiles join (like the admin endpoint uses)
    const joinQuery = `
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
        p.first_name,
        p.middle_name,
        p.last_name,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, '')) as full_name,
        p.address,
        p.barangay,
        p.city,
        p.province
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.is_active = TRUE
      ORDER BY u.created_at DESC
      LIMIT 10
    `;

    console.log('🔍 Executing join query...');
    const users = await executeQuery(joinQuery);
    console.log('✅ Join query successful:', users.length, 'users found');

    // Transform to match frontend expectations
    const transformedUsers = users.map(user => ({
      ...user,
      role: user.user_type || 'unknown',
      phone_number: user.phone || 'No phone',
      status: user.is_active ? 'active' : 'inactive',
      email_verified: user.is_verified,
      full_name: user.full_name || user.username || 'Unknown User',
      birth_date: new Date().toISOString(),
      address: user.address || 'Not provided'
    }));

    console.log('✅ Transformed users with profiles:', transformedUsers.length);

    res.json({
      success: true,
      users: transformedUsers,
      message: 'Join query test endpoint working'
    });

  } catch (error) {
    console.error('❌ Join endpoint error:', error.message);
    console.error('📋 Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Join test failed: ' + error.message,
      error: error.message
    });
  }
});

module.exports = router;