// auth.js - Authentication routes for MatiMatch
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const router = express.Router();

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';

// REGISTRATION ENDPOINT
router.post('/register', async (req, res) => {
  const {
    full_name,
    email,
    date_of_birth,
    phone_number,
    location,
    preferred_categories,
    password,
    user_type
  } = req.body;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check if user already exists
    const [existingUsers] = await connection.execute(
      'SELECT user_id FROM users WHERE email = ? OR username = ?',
      [email, email]
    );

    if (existingUsers.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Split full name into parts
    const nameParts = full_name.trim().split(' ');
    const first_name = nameParts[0];
    const last_name = nameParts[nameParts.length - 1];
    const middle_name = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : null;

    // Convert preferred_categories array to string if it's an array
    const categoriesStr = Array.isArray(preferred_categories) 
      ? preferred_categories.join(', ') 
      : preferred_categories || '';

    // Insert into users table
    const [userResult] = await connection.execute(
      `INSERT INTO users (
        username, 
        email, 
        password_hash, 
        phone, 
        user_type, 
        verification_status,
        created_at
      ) VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
      [
        email, // Using email as username
        email,
        hashedPassword,
        phone_number || null,
        user_type
      ]
    );

    const userId = userResult.insertId;

    // Determine address and barangay from location
    let address = location || '';
    let barangay = '';
    if (location && location.includes(',')) {
      const locationParts = location.split(',');
      barangay = locationParts[locationParts.length - 1].trim();
      address = locationParts.slice(0, -1).join(',').trim();
    }

    // Insert into user_profiles table
    await connection.execute(
      `INSERT INTO user_profiles (
        user_id,
        first_name,
        middle_name,
        last_name,
        birth_date,
        address,
        barangay,
        bio,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        userId,
        first_name,
        middle_name,
        last_name,
        date_of_birth || null,
        address,
        barangay,
        `${user_type === 'service_provider' ? 'Service Provider' : 'Service Seeker'} - ${categoriesStr || 'No specific categories'}`
      ]
    );

    await connection.commit();

    // Create JWT token
    const token = jwt.sign(
      { 
        user_id: userId, 
        email: email,
        user_type: user_type 
      }, 
      JWT_SECRET, 
      { expiresIn: '24h' }
    );

    // Return user data (without password)
    const userData = {
      user_id: userId,
      username: email,
      email: email,
      full_name: full_name,
      user_type: user_type,
      phone: phone_number,
      location: location,
      preferred_categories: categoriesStr,
      verification_status: 'pending'
    };

    res.status(201).json({
      message: 'Registration successful',
      token: token,
      user: userData
    });

  } catch (error) {
    await connection.rollback();
    console.error('Registration error:', error);
    
    // Check for duplicate entry error
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Email already exists' });
    } else {
      res.status(500).json({ message: 'Registration failed. Please try again.' });
    }
  } finally {
    connection.release();
  }
});

// LOGIN ENDPOINT
router.post('/login', async (req, res) => {
  const { email, password, remember_me } = req.body;

  const connection = await pool.getConnection();

  try {
    // Find user by email with profile data
    const [users] = await connection.execute(
      `SELECT 
        u.user_id, 
        u.username, 
        u.email, 
        u.password_hash, 
        u.phone, 
        u.user_type, 
        u.is_verified, 
        u.verification_status,
        u.is_active,
        p.first_name,
        p.middle_name,
        p.last_name,
        p.address,
        p.barangay,
        p.city,
        p.province,
        p.profile_picture,
        p.bio,
        p.trust_score,
        p.total_transactions
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.email = ? AND u.is_active = TRUE`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = users[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if account is verified (optional - remove if you don't want this restriction)
    if (!user.is_verified && user.verification_status !== 'approved') {
      return res.status(403).json({ 
        message: 'Account verification pending. Please complete your profile verification.',
        needsVerification: true 
      });
    }

    // Update last login
    await connection.execute(
      'UPDATE users SET last_login = NOW() WHERE user_id = ?',
      [user.user_id]
    );

    // Create JWT token with longer expiration if remember_me is true
    const tokenExpiry = remember_me ? '7d' : '24h';
    const token = jwt.sign(
      { 
        user_id: user.user_id, 
        email: user.email,
        user_type: user.user_type 
      }, 
      JWT_SECRET, 
      { expiresIn: tokenExpiry }
    );

    // Construct full name
    const fullName = [user.first_name, user.middle_name, user.last_name]
      .filter(Boolean)
      .join(' ');

    // Construct full location
    const fullLocation = [user.address, user.barangay, user.city, user.province]
      .filter(Boolean)
      .join(', ');

    // Return user data (without password)
    const userData = {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      full_name: fullName || user.username,
      user_type: user.user_type,
      phone: user.phone,
      location: fullLocation,
      verification_status: user.verification_status,
      is_verified: user.is_verified,
      trust_score: user.trust_score,
      total_transactions: user.total_transactions,
      profile_picture: user.profile_picture
    };

    res.json({
      message: 'Login successful',
      token: token,
      user: userData
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed. Please try again.' });
  } finally {
    connection.release();
  }
});

// MIDDLEWARE TO VERIFY JWT TOKEN
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// GET USER PROFILE (Protected route)
router.get('/profile', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [users] = await connection.execute(
      `SELECT 
        u.user_id, 
        u.username, 
        u.email, 
        u.phone, 
        u.user_type, 
        u.is_verified, 
        u.verification_status,
        u.created_at,
        p.first_name,
        p.middle_name,
        p.last_name,
        p.birth_date,
        p.gender,
        p.address,
        p.barangay,
        p.city,
        p.province,
        p.profile_picture,
        p.bio,
        p.trust_score,
        p.total_transactions
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.user_id = ?`,
      [req.user.user_id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];
    const fullName = [user.first_name, user.middle_name, user.last_name]
      .filter(Boolean)
      .join(' ');

    const userData = {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      full_name: fullName || user.username,
      phone: user.phone,
      user_type: user.user_type,
      verification_status: user.verification_status,
      is_verified: user.is_verified,
      trust_score: user.trust_score,
      total_transactions: user.total_transactions,
      profile: {
        first_name: user.first_name,
        middle_name: user.middle_name,
        last_name: user.last_name,
        birth_date: user.birth_date,
        gender: user.gender,
        address: user.address,
        barangay: user.barangay,
        city: user.city,
        province: user.province,
        profile_picture: user.profile_picture,
        bio: user.bio
      }
    };

    res.json({ user: userData });

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch profile' });
  } finally {
    connection.release();
  }
});

// UPDATE USER PROFILE (Protected route)
router.put('/profile', authenticateToken, async (req, res) => {
  const {
    first_name,
    middle_name,
    last_name,
    phone,
    birth_date,
    gender,
    address,
    barangay,
    bio
  } = req.body;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Update users table
    if (phone) {
      await connection.execute(
        'UPDATE users SET phone = ? WHERE user_id = ?',
        [phone, req.user.user_id]
      );
    }

    // Update user_profiles table
    await connection.execute(
      `UPDATE user_profiles SET 
        first_name = COALESCE(?, first_name),
        middle_name = ?,
        last_name = COALESCE(?, last_name),
        birth_date = ?,
        gender = ?,
        address = ?,
        barangay = ?,
        bio = ?,
        updated_at = NOW()
      WHERE user_id = ?`,
      [
        first_name,
        middle_name,
        last_name,
        birth_date,
        gender,
        address,
        barangay,
        bio,
        req.user.user_id
      ]
    );

    await connection.commit();
    res.json({ message: 'Profile updated successfully' });

  } catch (error) {
    await connection.rollback();
    console.error('Profile update error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  } finally {
    connection.release();
  }
});

// LOGOUT ENDPOINT
router.post('/logout', authenticateToken, (req, res) => {
  // In JWT, logout is handled client-side by removing the token
  res.json({ message: 'Logged out successfully' });
});

// CHECK TOKEN VALIDITY
router.get('/verify-token', authenticateToken, (req, res) => {
  res.json({ 
    valid: true, 
    user: {
      user_id: req.user.user_id,
      email: req.user.email,
      user_type: req.user.user_type
    }
  });
});

module.exports = router;