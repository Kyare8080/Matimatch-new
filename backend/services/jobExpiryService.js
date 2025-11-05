const { executeQuery } = require('../config/database');
const notificationManager = require('./NotificationManager');

class JobExpiryService {
  constructor() {
    this.checkInterval = 5 * 60 * 1000; // Check every 5 minutes for faster detection
  }

  // Start the expiry monitoring service
  start() {
    console.log('🕒 Job expiry monitoring service started');

    // Run immediately
    this.checkExpiredJobs();
    this.sendExpiryNotifications();
    this.cleanupOldInactiveExpiredPosts();

    // Set up interval
    setInterval(() => {
      this.checkExpiredJobs();
      this.sendExpiryNotifications();
      this.cleanupOldInactiveExpiredPosts();
    }, this.checkInterval);
  }

  // Check and delete expired job posts
  async checkExpiredJobs() {
    try {
      console.log('🔍 Checking for expired job posts...');

      // Optimized query with better indexing for faster execution
      const expiredJobs = await executeQuery(`
        SELECT sl.listing_id, sl.provider_id, sl.title, sl.expiry_datetime
        FROM service_listings sl
        WHERE sl.is_active = TRUE
        AND sl.expiry_datetime IS NOT NULL
        AND sl.expiry_datetime <= NOW()
        ORDER BY sl.expiry_datetime ASC
        LIMIT 100
      `);

      console.log(`📋 Found ${expiredJobs.length} expired job posts`);

      // Process expired jobs in batches for better performance
      for (const job of expiredJobs) {
        await this.deleteExpiredJob(job);
      }
    } catch (error) {
      console.error('❌ Error checking expired jobs:', error);
    }
  }

  // Delete an expired job post and send notification
  async deleteExpiredJob(job) {
    try {
      // First, find all users who have this job post in their favorites (optimized)
      const usersWithFavorites = await executeQuery(`
        SELECT DISTINCT uf.user_id
        FROM user_favorites uf
        WHERE uf.listing_id = ?
        LIMIT 1000
      `, [job.listing_id]);

      console.log(`📋 Found ${usersWithFavorites.length} users who favorited job: "${job.title}"`);

      // Create deletion notification for the provider using OOP NotificationManager
      await notificationManager.createJobExpiredNotification(job);

      // Create notifications for users who favorited this job post using OOP NotificationManager
      if (usersWithFavorites.length > 0) {
        await notificationManager.createBulkFavoriteExpiredNotifications(usersWithFavorites, job);
      }

      // Remove the job post from all users' favorites before deleting
      if (usersWithFavorites.length > 0) {
        await executeQuery(`
          DELETE FROM user_favorites
          WHERE listing_id = ?
        `, [job.listing_id]);
        console.log(`🗂️ Removed job from ${usersWithFavorites.length} users' favorites`);
      }

      // Delete related data (handle missing tables gracefully)
      try {
        // Try to delete job images if table exists
        await executeQuery(`
          DELETE FROM job_images
          WHERE listing_id = ?
        `, [job.listing_id]);
      } catch (error) {
        if (error.code !== 'ER_NO_SUCH_TABLE') {
          console.error('❌ Error deleting job images:', error);
        }
      }

      try {
        // Try to delete job applications if table exists
        await executeQuery(`
          DELETE FROM job_applications
          WHERE listing_id = ?
        `, [job.listing_id]);
      } catch (error) {
        if (error.code !== 'ER_NO_SUCH_TABLE') {
          console.error('❌ Error deleting job applications:', error);
        }
      }

      // Finally delete the job post permanently from database
      await executeQuery(`
        DELETE FROM service_listings
        WHERE listing_id = ?
      `, [job.listing_id]);

      console.log(`🗑️ Permanently deleted expired job post: "${job.title}" (ID: ${job.listing_id})`);
    } catch (error) {
      console.error(`❌ Error deleting expired job post ${job.listing_id}:`, error);
    }
  }

  // Send expiry warning notifications
  async sendExpiryNotifications() {
    try {
      console.log('📢 Checking for jobs needing expiry notifications...');

      // Find jobs expiring within 24 hours (1 day warning)
      const jobsExpiringSoon = await executeQuery(`
        SELECT listing_id, provider_id, title, expiry_datetime
        FROM service_listings
        WHERE expiry_datetime IS NOT NULL
        AND expiry_datetime > NOW()
        AND expiry_datetime <= DATE_ADD(NOW(), INTERVAL 24 HOUR)
        AND is_active = TRUE
      `);

      // Find jobs expiring within 1 hour (final warning)
      const jobsExpiringVerySoon = await executeQuery(`
        SELECT listing_id, provider_id, title, expiry_datetime
        FROM service_listings
        WHERE expiry_datetime IS NOT NULL
        AND expiry_datetime > NOW()
        AND expiry_datetime <= DATE_ADD(NOW(), INTERVAL 1 HOUR)
        AND is_active = TRUE
      `);

      // Send 24-hour warnings
      for (const job of jobsExpiringSoon) {
        await this.sendExpiryWarning(job, '24_hour');
      }

      // Send 1-hour warnings
      for (const job of jobsExpiringVerySoon) {
        await this.sendExpiryWarning(job, '1_hour');
      }

      console.log(`📬 Sent ${jobsExpiringSoon.length} 24-hour warnings and ${jobsExpiringVerySoon.length} 1-hour warnings`);
    } catch (error) {
      console.error('❌ Error sending expiry notifications:', error);
    }
  }

  // Send expiry warning notification
  async sendExpiryWarning(job, warningType) {
    try {
      // Check if notification already sent for this warning type
      const existingNotification = await executeQuery(`
        SELECT notification_id FROM notifications
        WHERE user_id = ?
        AND related_type = 'job_post'
        AND related_id = ?
        AND type = ?
        AND created_at >= DATE_SUB(NOW(), INTERVAL 25 HOUR)
      `, [job.provider_id, job.listing_id, `job_expiry_${warningType}`]);

      if (existingNotification.length > 0) {
        return; // Already sent this warning
      }

      // Use OOP NotificationManager for expiry warnings
      await notificationManager.createJobExpiryWarningNotification(job, warningType);

      console.log(`⚠️ Sent ${warningType} expiry warning for job: "${job.title}" (ID: ${job.listing_id})`);
    } catch (error) {
      console.error(`❌ Error sending ${warningType} warning for job ${job.listing_id}:`, error);
    }
  }

  // Get expiry status for a job post
  async getJobExpiryStatus(listingId) {
    try {
      const [job] = await executeQuery(`
        SELECT listing_id, expiry_datetime, is_active
        FROM service_listings
        WHERE listing_id = ?
      `, [listingId]);

      if (!job || !job.expiry_datetime) {
        return { status: 'no_expiry', expiryDate: null };
      }

      const now = new Date();
      const expiryDate = new Date(job.expiry_datetime);
      const timeUntilExpiry = expiryDate - now;

      if (timeUntilExpiry <= 0) {
        return { status: 'expired', expiryDate, timeUntilExpiry: 0 };
      } else if (timeUntilExpiry <= 60 * 60 * 1000) { // 1 hour
        return { status: 'expiring_very_soon', expiryDate, timeUntilExpiry };
      } else if (timeUntilExpiry <= 24 * 60 * 60 * 1000) { // 24 hours
        return { status: 'expiring_soon', expiryDate, timeUntilExpiry };
      } else {
        return { status: 'active', expiryDate, timeUntilExpiry };
      }
    } catch (error) {
      console.error('❌ Error getting job expiry status:', error);
      return { status: 'error', expiryDate: null };
    }
  }

  // Manual trigger for immediate expiry check and cleanup
  async triggerImmediateCheck() {
    console.log('🚀 Manual expiry check triggered');
    await this.checkExpiredJobs();
    await this.sendExpiryNotifications();
    await this.cleanupOldInactiveExpiredPosts();
    console.log('✅ Manual expiry check completed');
    return true;
  }

  // Cleanup old inactive posts that should have been deleted
  async cleanupOldInactiveExpiredPosts() {
    try {
      console.log('🧹 Cleaning up old inactive expired job posts...');

      // Find inactive posts that are expired
      const inactiveExpiredPosts = await executeQuery(`
        SELECT listing_id, provider_id, title, expiry_datetime
        FROM service_listings
        WHERE is_active = FALSE
        AND expiry_datetime IS NOT NULL
        AND expiry_datetime <= NOW()
      `);

      console.log(`📋 Found ${inactiveExpiredPosts.length} old inactive expired posts to clean up`);

      for (const post of inactiveExpiredPosts) {
        // Delete these posts permanently (they should have been deleted when they expired)
        await this.deleteExpiredJobPost(post);
      }
    } catch (error) {
      console.error('❌ Error cleaning up old inactive expired posts:', error);
    }
  }

  // Helper function to delete expired job post without creating notification (since it was already sent)
  async deleteExpiredJobPost(job) {
    try {
      // First, find all users who have this job post in their favorites for cleanup (optimized)
      const usersWithFavorites = await executeQuery(`
        SELECT DISTINCT uf.user_id
        FROM user_favorites uf
        WHERE uf.listing_id = ?
        LIMIT 1000
      `, [job.listing_id]);

      // Remove the job post from all users' favorites before deleting
      if (usersWithFavorites.length > 0) {
        await executeQuery(`
          DELETE FROM user_favorites
          WHERE listing_id = ?
        `, [job.listing_id]);
        console.log(`🗂️ Cleaned up favorites for ${usersWithFavorites.length} users from expired job: "${job.title}"`);
      }

      // Delete related data (handle missing tables gracefully)
      try {
        await executeQuery(`
          DELETE FROM job_images
          WHERE listing_id = ?
        `, [job.listing_id]);
      } catch (error) {
        if (error.code !== 'ER_NO_SUCH_TABLE') {
          console.error('❌ Error deleting job images:', error);
        }
      }

      try {
        await executeQuery(`
          DELETE FROM job_applications
          WHERE listing_id = ?
        `, [job.listing_id]);
      } catch (error) {
        if (error.code !== 'ER_NO_SUCH_TABLE') {
          console.error('❌ Error deleting job applications:', error);
        }
      }

      // Delete the job post permanently from database
      await executeQuery(`
        DELETE FROM service_listings
        WHERE listing_id = ?
      `, [job.listing_id]);

      console.log(`🗑️ Cleaned up old expired job post: "${job.title}" (ID: ${job.listing_id})`);
    } catch (error) {
      console.error(`❌ Error cleaning up expired job post ${job.listing_id}:`, error);
    }
  }
}

module.exports = new JobExpiryService();