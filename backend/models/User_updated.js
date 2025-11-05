const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { executeQuery, executeTransaction } = require('../config/database');

class User {
  constructor(userData = {}) {
    this.user_id = userData.user_id || null;
    this.username = userData.username || null;
    this.email = userData.email || null;
    this.phone = userData.phone || null;
    this.user_type = userData.user_type || null;
    this.is_verified = userData.is_verified || false;
    this.is_active = userData.is_active || true;
    this.created_at = userData.created_at || null;
    this.updated_at = userData.updated_at || null;
    this.last_login = userData.last_login || null;
    
    // Profile information (from user_profiles table)
    this.profile = {
      profile_id: userData.profile_id || null,
      first_name: userData.first_name || null,
      middle_name: userData.middle_name || null,
      last_name: userData.last_name || null,
      birth_date: userData.birth_date || null,
      gender: userData.gender || null,
      address: userData.address || null,
      barangay: userData.barangay || null,
      city: userData.city || 'Mati City',
      province: userData.province || 'Davao Oriental',
      profile_picture: userData.profile_picture || null,
      bio: userData.bio || null,
      average_rating: userData.average_rating || 5.00,
      total_reviews: userData.total_reviews || 0,
      total_bookings: userData.total_bookings || 0,
      trust_score: userData.trust_score || 100.00,
    };
  }

  // Create new user (UPDATED FOR NEW SCHEMA)
  static async create(userData) {
    const {
      email, password, user_type, phone_number, username,
      first_name, middle_name, last_name, date_of_birth,
      gender, address, barangay, city, province, bio
    } = userData;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user and profile in transaction
    const queries = [
      {
        query: `INSERT INTO users (
          username, email, password_hash, phone, user_type, 
          is_verified, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, FALSE, TRUE, NOW(), NOW())`,
        params: [
          username || email.split('@')[0], // Use email prefix if no username
          email, 
          hashedPassword, 
          phone_number || null, 
          user_type
        ]
      }
    ];

    const results = await executeTransaction(queries);
    const userId = results[0].insertId;

    // Create user profile
    await executeQuery(
      `INSERT INTO user_profiles (
        user_id, first_name, middle_name, last_name, birth_date,
        gender, address, barangay, city, province, bio,
        average_rating, total_reviews, total_bookings, trust_score,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5.00, 0, 0, 100.00, NOW(), NOW())`,
      [
        userId, 
        first_name || '', 
        middle_name || null, 
        last_name || '', 
        date_of_birth || null,
        gender || null,
        address || null,
        barangay || null,
        city || 'Mati City',
        province || 'Davao Oriental',
        bio || `New ${user_type.replace('_', ' ')} on MatiMatch`
      ]
    );

    // Return the created user
    const newUser = await User.findById(userId);
    return newUser;
  }

  // Find user by ID (UPDATED)
  static async findById(userId) {
    const query = `
      SELECT 
        u.user_id, u.username, u.email, u.phone, u.user_type, 
        u.is_verified, u.is_active, u.created_at, u.updated_at, u.last_login,
        p.profile_id, p.first_name, p.middle_name, p.last_name, p.birth_date,
        p.gender, p.address, p.barangay, p.city, p.province, 
        p.profile_picture, p.bio, p.average_rating, p.total_reviews, 
        p.total_bookings, p.trust_score
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.user_id = ?
    `;
    
    const users = await executeQuery(query, [userId]);
    return users.length > 0 ? new User(users[0]) : null;
  }

  // Find user by email (UPDATED)
  static async findByEmail(email) {
    const query = `
      SELECT 
        u.user_id, u.username, u.email, u.phone, u.user_type, 
        u.is_verified, u.is_active, u.created_at, u.updated_at, u.last_login,
        p.profile_id, p.first_name, p.middle_name, p.last_name, p.birth_date,
        p.gender, p.address, p.barangay, p.city, p.province, 
        p.profile_picture, p.bio, p.average_rating, p.total_reviews, 
        p.total_bookings, p.trust_score
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.email = ? AND u.is_active = TRUE
    `;
    
    const users = await executeQuery(query, [email]);
    return users.length > 0 ? new User(users[0]) : null;
  }

  // Find user by email with password (for login)
  static async findByEmailWithPassword(email) {
    const query = `
      SELECT 
        u.user_id, u.username, u.email, u.password_hash, u.phone, u.user_type, 
        u.is_verified, u.is_active, u.created_at, u.updated_at, u.last_login,
        p.profile_id, p.first_name, p.middle_name, p.last_name, p.birth_date,
        p.gender, p.address, p.barangay, p.city, p.province, 
        p.profile_picture, p.bio, p.average_rating, p.total_reviews, 
        p.total_bookings, p.trust_score
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.email = ? AND u.is_active = TRUE
    `;
    
    const users = await executeQuery(query, [email]);
    if (users.length > 0) {
      const userData = users[0];
      const user = new User(userData);
      user.password_hash = userData.password_hash;
      return user;
    }
    return null;
  }

  // Find user by email OR username with password (UPDATED)
  static async findByEmailOrUsernameWithPassword(emailOrUsername) {
    const query = `
      SELECT 
        u.user_id, u.username, u.email, u.password_hash, u.phone, u.user_type, 
        u.is_verified, u.is_active, u.created_at, u.updated_at, u.last_login,
        p.profile_id, p.first_name, p.middle_name, p.last_name, p.birth_date,
        p.gender, p.address, p.barangay, p.city, p.province, 
        p.profile_picture, p.bio, p.average_rating, p.total_reviews, 
        p.total_bookings, p.trust_score
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE (u.email = ? OR u.username = ?) AND u.is_active = TRUE
    `;
    
    const users = await executeQuery(query, [emailOrUsername, emailOrUsername]);
    if (users.length > 0) {
      const userData = users[0];
      const user = new User(userData);
      user.password_hash = userData.password_hash;
      return user;
    }
    return null;
  }

  // Login method (UPDATED)
  static async login(emailOrUsername, password) {
    try {
      const user = await User.findByEmailOrUsernameWithPassword(emailOrUsername);
      
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.is_active) {
        throw new Error('Account is deactivated');
      }

      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      
      if (!isValidPassword) {
        throw new Error('Invalid password');
      }

      // Update last login
      await executeQuery(
        'UPDATE users SET last_login = NOW(), updated_at = NOW() WHERE user_id = ?',
        [user.user_id]
      );
      user.last_login = new Date();

      // Remove password hash before returning
      delete user.password_hash;
      
      return user;
    } catch (error) {
      console.error('Login error:', error.message);
      throw error;
    }
  }

  // Generate JWT token
  generateJWT() {
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
    
    return jwt.sign(
      {
        user_id: this.user_id,
        email: this.email,
        username: this.username,
        user_type: this.user_type,
        is_verified: this.is_verified
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
  }

  // Update user profile
  async updateProfile(updates) {
    const {
      first_name, middle_name, last_name, birth_date, gender,
      address, barangay, city, province, bio, profile_picture, phone
    } = updates;

    // Update user table
    if (phone !== undefined) {
      await executeQuery(
        'UPDATE users SET phone = ?, updated_at = NOW() WHERE user_id = ?',
        [phone, this.user_id]
      );
      this.phone = phone;
    }

    // Update user_profiles table
    await executeQuery(
      `UPDATE user_profiles SET 
        first_name = ?, middle_name = ?, last_name = ?, birth_date = ?,
        gender = ?, address = ?, barangay = ?, city = ?, province = ?,
        bio = ?, profile_picture = ?, updated_at = NOW()
      WHERE user_id = ?`,
      [
        first_name || this.profile.first_name,
        middle_name || this.profile.middle_name,
        last_name || this.profile.last_name,
        birth_date || this.profile.birth_date,
        gender || this.profile.gender,
        address || this.profile.address,
        barangay || this.profile.barangay,
        city || this.profile.city,
        province || this.profile.province,
        bio || this.profile.bio,
        profile_picture || this.profile.profile_picture,
        this.user_id
      ]
    );

    // Update local data
    Object.assign(this.profile, {
      first_name: first_name || this.profile.first_name,
      middle_name: middle_name || this.profile.middle_name,
      last_name: last_name || this.profile.last_name,
      birth_date: birth_date || this.profile.birth_date,
      gender: gender || this.profile.gender,
      address: address || this.profile.address,
      barangay: barangay || this.profile.barangay,
      city: city || this.profile.city,
      province: province || this.profile.province,
      bio: bio || this.profile.bio,
      profile_picture: profile_picture || this.profile.profile_picture
    });

    return this;
  }

  // Convert to JSON (for API responses)
  toJSON() {
    return {
      user_id: this.user_id,
      username: this.username,
      email: this.email,
      phone: this.phone,
      user_type: this.user_type,
      is_verified: this.is_verified,
      is_active: this.is_active,
      created_at: this.created_at,
      last_login: this.last_login,
      profile: this.profile
    };
  }

  // Get full name
  getFullName() {
    const { first_name, middle_name, last_name } = this.profile;
    return [first_name, middle_name, last_name].filter(Boolean).join(' ') || this.username || this.email;
  }
}

module.exports = User;