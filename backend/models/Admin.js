const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { executeQuery, executeTransaction } = require('../config/database');

class Admin {
  constructor(adminData = {}) {
    this.admin_id = adminData.admin_id || null;
    this.username = adminData.username || null;
    this.email = adminData.email || null;
    this.first_name = adminData.first_name || null;
    this.last_name = adminData.last_name || null;
    this.phone = adminData.phone || null;
    this.profile_picture = adminData.profile_picture || null;
    this.admin_role = adminData.admin_role || 'support_admin';
    this.position = adminData.position || null;
    this.department = adminData.department || null;
    this.is_active = adminData.is_active || true;
    this.is_verified = adminData.is_verified || false;
    this.last_login = adminData.last_login || null;
    this.login_attempts = adminData.login_attempts || 0;
    this.locked_until = adminData.locked_until || null;
    this.created_at = adminData.created_at || null;
    this.created_by = adminData.created_by || null;
    
    // Permissions (loaded separately)
    this.permissions = [];
  }

  // Admin Login
  static async login(emailOrUsername, password) {
    try {
      // Find admin by email or username
      const admin = await Admin.findByEmailOrUsernameWithPassword(emailOrUsername);
      
      if (!admin) {
        throw new Error('Admin not found');
      }

      if (!admin.is_active) {
        throw new Error('Admin account is deactivated');
      }

      // Check if account is locked
      if (admin.locked_until && new Date() < new Date(admin.locked_until)) {
        throw new Error('Account is temporarily locked. Please try again later.');
      }

      // Verify password - handle both PHP ($2y$) and Node.js ($2b$) bcrypt hash formats
      let hashToCompare = admin.password_hash;
      
      // Convert PHP's $2y$ format to Node.js compatible $2b$ format
      if (hashToCompare.startsWith('$2y$')) {
        hashToCompare = hashToCompare.replace('$2y$', '$2b$');
      }

      const isValidPassword = await bcrypt.compare(password, hashToCompare);
      
      if (!isValidPassword) {
        // Increment login attempts
        await Admin.incrementLoginAttempts(admin.admin_id);
        throw new Error('Invalid password');
      }

      // Reset login attempts and update last login
      await executeQuery(
        `UPDATE admin_users SET 
         login_attempts = 0, locked_until = NULL, last_login = NOW() 
         WHERE admin_id = ?`,
        [admin.admin_id]
      );

      // Load admin permissions
      await admin.loadPermissions();

      // Log login activity
      await Admin.logActivity(admin.admin_id, 'login', null, null, 'Admin logged in successfully');

      // Remove password hash before returning
      delete admin.password_hash;
      admin.last_login = new Date();
      
      return admin;
    } catch (error) {
      console.error('Admin login error:', error.message);
      throw error;
    }
  }

  // Find admin by email or username with password
  static async findByEmailOrUsernameWithPassword(emailOrUsername) {
    const query = `
      SELECT admin_id, username, email, password_hash, first_name, last_name, 
             phone, profile_picture, admin_role, position, department,
             is_active, is_verified, last_login, login_attempts, locked_until,
             created_at, created_by
      FROM admin_users 
      WHERE (email = ? OR username = ?) AND is_active = TRUE
    `;
    
    const admins = await executeQuery(query, [emailOrUsername, emailOrUsername]);
    if (admins.length > 0) {
      const adminData = admins[0];
      const admin = new Admin(adminData);
      admin.password_hash = adminData.password_hash;
      return admin;
    }
    return null;
  }

  // Find admin by ID
  static async findById(adminId) {
    const query = `
      SELECT admin_id, username, email, first_name, last_name, 
             phone, profile_picture, admin_role, position, department,
             is_active, is_verified, last_login, login_attempts, locked_until,
             created_at, created_by
      FROM admin_users 
      WHERE admin_id = ? AND is_active = TRUE
    `;
    
    const admins = await executeQuery(query, [adminId]);
    if (admins.length > 0) {
      const admin = new Admin(admins[0]);
      await admin.loadPermissions();
      return admin;
    }
    return null;
  }

  // Load admin permissions
  async loadPermissions() {
    const query = `
      SELECT DISTINCT p.permission_name, p.permission_category, p.description
      FROM admin_role_permissions arp
      JOIN admin_permissions p ON arp.permission_id = p.permission_id
      WHERE arp.admin_role = ? AND p.is_active = TRUE
    `;
    
    const permissions = await executeQuery(query, [this.admin_role]);
    this.permissions = permissions;
    return this.permissions;
  }

  // Check if admin has specific permission
  hasPermission(permissionName) {
    return this.permissions.some(p => p.permission_name === permissionName);
  }

  // Check if admin has permission in category
  hasPermissionInCategory(category) {
    return this.permissions.some(p => p.permission_category === category);
  }

  // Increment login attempts
  static async incrementLoginAttempts(adminId) {
    const query = `
      UPDATE admin_users 
      SET login_attempts = login_attempts + 1,
          locked_until = CASE 
            WHEN login_attempts >= 4 THEN DATE_ADD(NOW(), INTERVAL 30 MINUTE)
            ELSE locked_until 
          END
      WHERE admin_id = ?
    `;
    
    await executeQuery(query, [adminId]);
  }

  // Create new admin
  static async create(adminData) {
    const {
      username, email, password, first_name, last_name, phone,
      admin_role, position, department, created_by
    } = adminData;

    // Check if admin already exists
    const existingAdmin = await Admin.findByEmailOrUsernameWithPassword(email);
    if (existingAdmin) {
      throw new Error('Admin with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create admin
    const query = `
      INSERT INTO admin_users (
        username, email, password_hash, first_name, last_name, phone,
        admin_role, position, department, created_by, is_active, is_verified,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, FALSE, NOW())
    `;
    
    const result = await executeQuery(query, [
      username, email, hashedPassword, first_name, last_name, phone,
      admin_role || 'support_admin', position, department, created_by
    ]);

    // Log creation activity
    if (created_by) {
      await Admin.logActivity(
        created_by, 'user_create', 'admin', result.insertId, 
        `Created new admin: ${username} (${admin_role})`
      );
    }

    return await Admin.findById(result.insertId);
  }

  // Update admin profile
  async updateProfile(updates) {
    const {
      first_name, last_name, phone, position, department, profile_picture
    } = updates;

    const query = `
      UPDATE admin_users SET 
        first_name = ?, last_name = ?, phone = ?, position = ?, 
        department = ?, profile_picture = ?
      WHERE admin_id = ?
    `;
    
    await executeQuery(query, [
      first_name || this.first_name,
      last_name || this.last_name,
      phone || this.phone,
      position || this.position,
      department || this.department,
      profile_picture || this.profile_picture,
      this.admin_id
    ]);

    // Update local data
    Object.assign(this, {
      first_name: first_name || this.first_name,
      last_name: last_name || this.last_name,
      phone: phone || this.phone,
      position: position || this.position,
      department: department || this.department,
      profile_picture: profile_picture || this.profile_picture
    });

    return this;
  }

  // Log admin activity
  static async logActivity(adminId, actionType, targetType = null, targetId = null, description = '', ipAddress = null, userAgent = null) {
    const query = `
      INSERT INTO admin_activity_logs (
        admin_id, action_type, target_type, target_id, description, 
        ip_address, user_agent, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `;
    
    await executeQuery(query, [
      adminId, actionType, targetType, targetId, description, ipAddress, userAgent
    ]);
  }

  // Get admin activity logs
  static async getActivityLogs(adminId = null, limit = 50) {
    let query = `
      SELECT al.*, CONCAT(au.first_name, ' ', au.last_name) as admin_name, au.admin_role
      FROM admin_activity_logs al
      JOIN admin_users au ON al.admin_id = au.admin_id
    `;
    
    let params = [];
    if (adminId) {
      query += ' WHERE al.admin_id = ?';
      params.push(adminId);
    }
    
    query += ' ORDER BY al.created_at DESC LIMIT ?';
    params.push(limit);
    
    return await executeQuery(query, params);
  }

  // Get all admins
  static async getAll() {
    const query = `
      SELECT admin_id, username, email, first_name, last_name, 
             phone, admin_role, position, department, is_active, 
             is_verified, last_login, created_at
      FROM admin_users 
      ORDER BY admin_role, last_name, first_name
    `;
    
    const admins = await executeQuery(query);
    return admins.map(adminData => new Admin(adminData));
  }

  // Generate JWT token
  generateJWT() {
    const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';
    
    return jwt.sign(
      {
        admin_id: this.admin_id,
        email: this.email,
        username: this.username,
        admin_role: this.admin_role,
        permissions: this.permissions.map(p => p.permission_name),
        type: 'admin'
      },
      JWT_SECRET,
      { expiresIn: '8h' } // Shorter expiry for admin sessions
    );
  }

  // Convert to JSON (for API responses)
  toJSON() {
    return {
      admin_id: this.admin_id,
      username: this.username,
      email: this.email,
      first_name: this.first_name,
      last_name: this.last_name,
      full_name: `${this.first_name} ${this.last_name}`,
      phone: this.phone,
      profile_picture: this.profile_picture,
      admin_role: this.admin_role,
      position: this.position,
      department: this.department,
      is_active: this.is_active,
      is_verified: this.is_verified,
      last_login: this.last_login,
      created_at: this.created_at,
      permissions: this.permissions
    };
  }

  // Get role display name
  getRoleDisplayName() {
    const roleNames = {
      'super_admin': 'Super Administrator',
      'platform_manager': 'Platform Manager', 
      'user_moderator': 'User Moderator',
      'content_manager': 'Content Manager',
      'support_admin': 'Support Administrator',
      'finance_admin': 'Finance Administrator',
      'analytics_admin': 'Analytics Administrator'
    };
    
    return roleNames[this.admin_role] || this.admin_role;
  }
}

module.exports = Admin;