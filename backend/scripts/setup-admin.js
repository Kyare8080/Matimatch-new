#!/usr/bin/env node
// setup-admin.js - Database initialization script to create admin user

const bcrypt = require('bcrypt');
const readline = require('readline');
const { executeQuery, testConnection } = require('../config/database');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupAdmin() {
  console.log('🚀 MatiMatch Admin Setup');
  console.log('========================\n');

  try {
    // Test database connection first
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.error('❌ Cannot connect to database. Please check your .env configuration.');
      process.exit(1);
    }

    // Check if admin already exists
    const existingAdmins = await executeQuery(
      'SELECT user_id, email, username FROM users WHERE user_type = "admin"'
    );

    if (existingAdmins.length > 0) {
      console.log('ℹ️  Existing admin users found:');
      existingAdmins.forEach(admin => {
        console.log(`   - ${admin.email} (ID: ${admin.user_id})`);
      });
      console.log();

      const choice = await question('Do you want to (1) Create new admin, (2) Reset existing admin password, or (3) Exit? [1/2/3]: ');
      
      if (choice === '3') {
        console.log('👋 Setup cancelled.');
        process.exit(0);
      }

      if (choice === '2') {
        // Reset existing admin password
        const adminEmail = await question('Enter admin email to reset: ');
        const newPassword = await question('Enter new password: ');
        
        if (!newPassword || newPassword.length < 6) {
          console.log('❌ Password must be at least 6 characters long.');
          process.exit(1);
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);
        
        const result = await executeQuery(
          'UPDATE users SET password_hash = ? WHERE email = ? AND user_type = "admin"',
          [hashedPassword, adminEmail]
        );

        if (result.affectedRows > 0) {
          console.log('✅ Admin password updated successfully!');
          console.log(`📧 Email: ${adminEmail}`);
          console.log(`🔑 New password: ${newPassword}`);
        } else {
          console.log('❌ Admin user not found with that email.');
        }
        
        process.exit(0);
      }
    }

    // Create new admin
    console.log('Creating new admin user...\n');
    
    const email = await question('Enter admin email: ');
    const username = await question('Enter admin username: ');
    const password = await question('Enter admin password: ');
    const firstName = await question('Enter first name: ');
    const lastName = await question('Enter last name: ');

    // Validate inputs
    if (!email || !username || !password || !firstName || !lastName) {
      console.log('❌ All fields are required.');
      process.exit(1);
    }

    if (password.length < 6) {
      console.log('❌ Password must be at least 6 characters long.');
      process.exit(1);
    }

    // Check if email already exists
    const existingUser = await executeQuery(
      'SELECT user_id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      console.log('❌ User with this email already exists.');
      process.exit(1);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Insert admin user
    const userResult = await executeQuery(
      `INSERT INTO users (
        username, email, password_hash, user_type, 
        is_verified, verification_status, is_active, created_at
      ) VALUES (?, ?, ?, 'admin', TRUE, 'approved', TRUE, NOW())`,
      [username, email, hashedPassword]
    );

    const userId = userResult.insertId;

    // Insert admin profile
    await executeQuery(
      `INSERT INTO user_profiles (
        user_id, first_name, last_name, address, barangay, 
        city, province, trust_score, created_at
      ) VALUES (?, ?, ?, 'Admin Office', 'Central', 'Mati City', 'Davao Oriental', 5.00, NOW())`,
      [userId, firstName, lastName]
    );

    console.log('\n✅ Admin user created successfully!');
    console.log('=================================');
    console.log(`📧 Email: ${email}`);
    console.log(`👤 Username: ${username}`);
    console.log(`🔑 Password: ${password}`);
    console.log(`🆔 User ID: ${userId}`);
    console.log('\n🎉 You can now login to the admin panel!');

  } catch (error) {
    console.error('❌ Error setting up admin:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    process.exit(0);
  }
}

// Run the setup
setupAdmin();