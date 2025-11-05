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
    this.verification_status = userData.verification_status || 'pending';
    this.is_active = userData.is_active || true;
    this.created_at = userData.created_at || null;
    this.last_login = userData.last_login || null;
    
    this.profile = {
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
      trust_score: userData.trust_score || 5.00,
      total_transactions: userData.total_transactions || 0
    };
  }

  static async create(userData) {
    const {
      username,
      full_name,
      first_name,
      middle_name,
      last_name,
      email,
      password,
      phone_number,
      user_type,
      date_of_birth,
      location,
      address,
      barangay,
      preferred_categories
    } = userData;

    try {
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      
      // Use provided individual name fields or parse from full_name
      let finalFirstName, finalMiddleName, finalLastName;
      
      if (first_name && last_name) {
        // Individual name fields provided
        finalFirstName = first_name.trim();
        finalMiddleName = middle_name ? middle_name.trim() : null;
        finalLastName = last_name.trim();
      } else if (full_name) {
        // Parse from full_name (fallback for legacy)
        const nameParts = full_name.trim().split(' ');
        finalFirstName = nameParts[0];
        finalLastName = nameParts[nameParts.length - 1];
        finalMiddleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : null;
      } else {
        throw new Error('Name information is required');
      }

      // Handle address and barangay - use provided fields or parse from location
      let finalAddress = address || '';
      let finalBarangay = barangay || '';
      
      // Fallback: if no separate address/barangay provided, try to parse from location
      if (!finalAddress && !finalBarangay && location) {
        if (location.includes('Barangay')) {
          const parts = location.split(',');
          for (let i = 0; i < parts.length; i++) {
            const part = parts[i].trim();
            if (part.startsWith('Barangay ')) {
              finalBarangay = part.replace('Barangay ', '');
              break;
            }
          }
          finalAddress = parts.filter(part => !part.trim().startsWith('Barangay ')).join(',').trim();
        } else {
          finalAddress = location;
        }
      }

      const categoriesStr = Array.isArray(preferred_categories) 
        ? preferred_categories.join(', ') 
        : preferred_categories || '';

      const queries = [
        {
          query: `INSERT INTO users (
            username, email, password_hash, phone, user_type, 
            verification_status, created_at
          ) VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
          params: [username || email, email, hashedPassword, phone_number || null, user_type]
        }
      ];

      const results = await executeTransaction(queries);
      const userId = results[0].insertId;

      await executeQuery(
        `INSERT INTO user_profiles (
          user_id, first_name, middle_name, last_name, birth_date,
          address, barangay, bio, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          userId, finalFirstName, finalMiddleName, finalLastName, date_of_birth || null,
          finalAddress, finalBarangay,
          `${user_type === 'service_provider' ? 'Service Provider' : 'Service Seeker'} - ${categoriesStr || 'No specific categories'}`
        ]
      );

      const newUser = await User.findById(userId);
      return newUser;

    } catch (error) {
      throw error;
    }
  }

  static async authenticate(emailOrUsername, password) {
    try {
      const user = await User.findByEmailOrUsernameWithPassword(emailOrUsername);
      if (!user) {
        return null;
      }

      // Handle both PHP ($2y$) and Node.js ($2b$) bcrypt hash formats
      let hashToCompare = user.password_hash;
      
      // Convert PHP's $2y$ format to Node.js compatible $2b$ format
      if (hashToCompare.startsWith('$2y$')) {
        hashToCompare = hashToCompare.replace('$2y$', '$2b$');
      }

      const isValidPassword = await bcrypt.compare(password, hashToCompare);
      if (!isValidPassword) {
        return null;
      }

      await user.updateLastLogin();
      return user;
    } catch (error) {
      throw error;
    }
  }

  static async findById(userId) {
    try {
      const results = await executeQuery(
        `SELECT 
          u.user_id, u.username, u.email, u.phone, u.user_type, 
          u.is_verified, u.verification_status, u.is_active, u.created_at, u.last_login,
          p.first_name, p.middle_name, p.last_name, p.birth_date, p.gender,
          p.address, p.barangay, p.city, p.province, p.profile_picture, p.bio,
          p.trust_score, p.total_transactions
        FROM users u
        LEFT JOIN user_profiles p ON u.user_id = p.user_id
        WHERE u.user_id = ? AND u.is_active = TRUE`,
        [userId]
      );

      if (results.length === 0) {
        return null;
      }

      return new User(results[0]);
    } catch (error) {
      throw error;
    }
  }

  static async findByEmail(email) {
    try {
      const results = await executeQuery(
        `SELECT 
          u.user_id, u.username, u.email, u.phone, u.user_type, 
          u.is_verified, u.verification_status, u.is_active, u.created_at, u.last_login,
          p.first_name, p.middle_name, p.last_name, p.birth_date, p.gender,
          p.address, p.barangay, p.city, p.province, p.profile_picture, p.bio,
          p.trust_score, p.total_transactions
        FROM users u
        LEFT JOIN user_profiles p ON u.user_id = p.user_id
        WHERE u.email = ? AND u.is_active = TRUE`,
        [email]
      );

      if (results.length === 0) {
        return null;
      }

      return new User(results[0]);
    } catch (error) {
      throw error;
    }
  }

  static async findByEmailWithPassword(email) {
    try {
      const results = await executeQuery(
        `SELECT 
          u.user_id, u.username, u.email, u.password_hash, u.phone, u.user_type, 
          u.is_verified, u.verification_status, u.is_active, u.created_at, u.last_login,
          p.first_name, p.middle_name, p.last_name, p.birth_date, p.gender,
          p.address, p.barangay, p.city, p.province, p.profile_picture, p.bio,
          p.trust_score, p.total_transactions
        FROM users u
        LEFT JOIN user_profiles p ON u.user_id = p.user_id
        WHERE u.email = ? AND u.is_active = TRUE`,
        [email]
      );

      if (results.length === 0) {
        return null;
      }

      const userData = results[0];
      const user = new User(userData);
      user.password_hash = userData.password_hash;
      return user;
    } catch (error) {
      throw error;
    }
  }

  static async findByEmailOrUsernameWithPassword(emailOrUsername) {
    try {
      const results = await executeQuery(
        `SELECT 
          u.user_id, u.username, u.email, u.password_hash, u.phone, u.user_type, 
          u.is_verified, u.verification_status, u.is_active, u.created_at, u.last_login,
          p.first_name, p.middle_name, p.last_name, p.birth_date, p.gender,
          p.address, p.barangay, p.city, p.province, p.profile_picture, p.bio,
          p.trust_score, p.total_transactions
        FROM users u
        LEFT JOIN user_profiles p ON u.user_id = p.user_id
        WHERE (u.email = ? OR u.username = ?) AND u.is_active = TRUE`,
        [emailOrUsername, emailOrUsername]
      );

      if (results.length === 0) {
        return null;
      }

      const userData = results[0];
      const user = new User(userData);
      user.password_hash = userData.password_hash;
      return user;
    } catch (error) {
      throw error;
    }
  }

  async updateLastLogin() {
    try {
      await executeQuery(
        'UPDATE users SET last_login = NOW() WHERE user_id = ?',
        [this.user_id]
      );
      this.last_login = new Date();
    } catch (error) {
      throw error;
    }
  }

  async updateProfile(profileData) {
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
    } = profileData;

    try {
      const queries = [];

      if (phone) {
        queries.push({
          query: 'UPDATE users SET phone = ? WHERE user_id = ?',
          params: [phone, this.user_id]
        });
      }

      queries.push({
        query: `UPDATE user_profiles SET 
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
        params: [
          first_name, middle_name, last_name, birth_date,
          gender, address, barangay, bio, this.user_id
        ]
      });

      await executeTransaction(queries);
      
      if (phone) this.phone = phone;
      if (first_name) this.profile.first_name = first_name;
      if (middle_name) this.profile.middle_name = middle_name;
      if (last_name) this.profile.last_name = last_name;
      if (birth_date) this.profile.birth_date = birth_date;
      if (gender) this.profile.gender = gender;
      if (address) this.profile.address = address;
      if (barangay) this.profile.barangay = barangay;
      if (bio) this.profile.bio = bio;

      return this;
    } catch (error) {
      throw error;
    }
  }

  async changePassword(currentPassword, newPassword) {
    try {
      const userWithPassword = await User.findByEmailWithPassword(this.email);
      
      const isValidPassword = await bcrypt.compare(currentPassword, userWithPassword.password_hash);
      if (!isValidPassword) {
        throw new Error('Current password is incorrect');
      }

      const hashedNewPassword = await bcrypt.hash(newPassword, 12);
      
      await executeQuery(
        'UPDATE users SET password_hash = ? WHERE user_id = ?',
        [hashedNewPassword, this.user_id]
      );

      return true;
    } catch (error) {
      throw error;
    }
  }

  generateJWT(rememberMe = false) {
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
    const expiresIn = rememberMe ? '7d' : '24h';

    return jwt.sign(
      {
        user_id: this.user_id,
        email: this.email,
        user_type: this.user_type
      },
      JWT_SECRET,
      { expiresIn }
    );
  }

  getFullName() {
    return [this.profile.first_name, this.profile.middle_name, this.profile.last_name]
      .filter(Boolean)
      .join(' ') || this.username;
  }

  getFullLocation() {
    return [this.profile.address, this.profile.barangay, this.profile.city, this.profile.province]
      .filter(Boolean)
      .join(', ');
  }

  toJSON() {
    return {
      user_id: this.user_id,
      username: this.username,
      email: this.email,
      full_name: this.getFullName(),
      user_type: this.user_type,
      phone: this.phone,
      location: this.getFullLocation(),
      verification_status: this.verification_status,
      is_verified: this.is_verified,
      trust_score: this.profile.trust_score,
      total_transactions: this.profile.total_transactions,
      profile_picture: this.profile.profile_picture,
      profile: this.profile
    };
  }

  static verifyJWT(token) {
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
    
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return null;
    }
  }

  async deactivate() {
    try {
      await executeQuery(
        'UPDATE users SET is_active = FALSE WHERE user_id = ?',
        [this.user_id]
      );
      this.is_active = false;
      return this;
    } catch (error) {
      throw error;
    }
  }

  async activate() {
    try {
      await executeQuery(
        'UPDATE users SET is_active = TRUE WHERE user_id = ?',
        [this.user_id]
      );
      this.is_active = true;
      return this;
    } catch (error) {
      throw error;
    }
  }

  isServiceProvider() {
    return this.user_type === 'service_provider';
  }

  isServiceSeeker() {
    return this.user_type === 'service_seeker';
  }

  isAdmin() {
    return this.user_type === 'admin';
  }
}

module.exports = User;