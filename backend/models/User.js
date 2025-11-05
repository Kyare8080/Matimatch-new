const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { executeQuery, executeTransaction } = require('../config/database');

class User {
  constructor(userData = {}) {
    this.user_id = userData.user_id || null;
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
      email, password, user_type, phone_number,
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
          email, password_hash, phone, user_type,
          is_verified, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, FALSE, TRUE, NOW(), NOW())`,
        params: [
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
        u.user_id, u.email, u.phone, u.user_type,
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
        u.user_id, u.email, u.phone, u.user_type,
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
        u.user_id, u.email, u.password_hash, u.phone, u.user_type,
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

  // Find user by email with password and ban info (UPDATED)
  static async findByEmailOrUsernameWithPassword(email) {
    const query = `
      SELECT
        u.user_id, u.email, u.password_hash, u.phone, u.user_type,
        u.is_verified, u.is_active, u.created_at, u.updated_at, u.last_login,
        u.ban_until, u.ban_reason, u.banned_at,
        p.profile_id, p.first_name, p.middle_name, p.last_name, p.birth_date,
        p.gender, p.address, p.barangay, p.city, p.province,
        p.profile_picture, p.bio, p.average_rating, p.total_reviews,
        p.total_bookings, p.trust_score
      FROM users u
      LEFT JOIN user_profiles p ON u.user_id = p.user_id
      WHERE u.email = ?
    `;

    const users = await executeQuery(query, [email]);
    if (users.length > 0) {
      const userData = users[0];
      const user = new User(userData);
      user.password_hash = userData.password_hash;
      user.ban_until = userData.ban_until;
      user.ban_reason = userData.ban_reason;
      user.banned_at = userData.banned_at;
      return user;
    }
    return null;
  }

  // Login method (UPDATED)
  static async login(email, password) {
    try {
      const user = await User.findByEmailOrUsernameWithPassword(email);

      if (!user) {
        throw new Error('Invalid credentials');
      }

      // Check if user is banned (has ban information)
      if (user.ban_until) {
        const banEndDate = new Date(user.ban_until);
        const currentDate = new Date();

        // If ban is still active
        if (banEndDate > currentDate) {
          const banReason = user.ban_reason || 'violating community guidelines';
          const banEndDateFormatted = banEndDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });

          const banMessage = `You are currently banned for ${banReason}. You can login back on ${banEndDateFormatted}. Please don't repeat this behavior again.`;
          throw new Error(banMessage);
        } else {
          // Ban has expired, clear ban data and reactivate account
          await executeQuery(
            'UPDATE users SET ban_until = NULL, ban_reason = NULL, banned_at = NULL, is_active = TRUE WHERE user_id = ?',
            [user.user_id]
          );
          user.ban_until = null;
          user.ban_reason = null;
          user.banned_at = null;
          user.is_active = true;
        }
      }

      // Check if user is inactive (not banned but deactivated)
      if (!user.is_active) {
        throw new Error('Account is deactivated');
      }

      // Handle both PHP ($2y$) and Node.js ($2b$) bcrypt hash formats
      let hashToCompare = user.password_hash;

      // Convert PHP's $2y$ format to Node.js compatible $2b$ format
      if (hashToCompare.startsWith('$2y$')) {
        hashToCompare = hashToCompare.replace('$2y$', '$2b$');
      }

      const isValidPassword = await bcrypt.compare(password, hashToCompare);

      if (!isValidPassword) {
        throw new Error('Invalid credentials');
      }

      // Update last login
      await executeQuery(
        'UPDATE users SET last_login = NOW(), updated_at = NOW() WHERE user_id = ?',
        [user.user_id]
      );
      user.last_login = new Date();

      // Remove password hash and ban info before returning
      delete user.password_hash;
      delete user.ban_until;
      delete user.ban_reason;
      delete user.banned_at;

      return user;
    } catch (error) {
      console.error('Login error:', error.message);
      throw error;
    }
  }

  // Authenticate method (for compatibility with auth routes)
  static async authenticate(email, password) {
    return await User.login(email, password);
  }

  // Generate JWT token
  generateJWT(rememberMe = false) {
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
    const expiresIn = rememberMe ? '7d' : '24h';

    return jwt.sign(
      {
        user_id: this.user_id,
        email: this.email,
        user_type: this.user_type,
        is_verified: this.is_verified
      },
      JWT_SECRET,
      { expiresIn }
    );
  }

  // Verify JWT token (static method)
  static verifyJWT(token) {
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
    
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return null;
    }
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

  // Change password method
  async changePassword(currentPassword, newPassword) {
    try {
      const userWithPassword = await User.findByEmailWithPassword(this.email);
      
      if (!userWithPassword) {
        throw new Error('User not found');
      }
      
      const isValidPassword = await bcrypt.compare(currentPassword, userWithPassword.password_hash);
      if (!isValidPassword) {
        throw new Error('Current password is incorrect');
      }

      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      
      await executeQuery(
        'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE user_id = ?',
        [hashedNewPassword, this.user_id]
      );

      return true;
    } catch (error) {
      throw error;
    }
  }

  // Get full name
  getFullName() {
    const { first_name, middle_name, last_name } = this.profile;
    return [first_name, middle_name, last_name].filter(Boolean).join(' ') || this.email;
  }
}

module.exports = User;