const { executeQuery } = require('../config/database');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  try {
    console.log('📋 Running notifications table migration...');

    // Check if notifications table exists
    const tableCheck = await executeQuery(`
      SELECT COUNT(*) as count
      FROM information_schema.tables
      WHERE table_schema = DATABASE()
      AND table_name = 'notifications'
    `);

    if (tableCheck[0].count > 0) {
      console.log('✅ Notifications table already exists. Skipping migration.');
      return;
    }

    // Read migration file
    const migrationPath = path.join(__dirname, '../migrations/create_notifications_table.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Split SQL by semicolons and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    for (const statement of statements) {
      if (statement.toUpperCase().startsWith('CREATE TABLE')) {
        await executeQuery(statement);
        console.log('✅ Created notifications table');
      } else if (statement.toUpperCase().startsWith('INSERT')) {
        await executeQuery(statement);
        console.log('✅ Inserted example notifications');
      }
    }

    console.log('🎉 Migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run migration if called directly
if (require.main === module) {
  runMigration()
    .then(() => {
      console.log('Migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration script failed:', error);
      process.exit(1);
    });
}

module.exports = { runMigration };