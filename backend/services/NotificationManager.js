const { executeQuery } = require('../config/database');

/**
 * NotificationManager - OOP-based notification management system
 * Handles creation, delivery, and management of all notification types
 */
class NotificationManager {
  constructor() {
    this.notificationTypes = {
      JOB_EXPIRED: 'job_expired',
      FAVORITE_EXPIRED: 'favorite_expired',
      JOB_EXPIRY_24H: 'job_expiry_24_hour',
      JOB_EXPIRY_1H: 'job_expiry_1_hour',
      BOOKING: 'booking',
      PAYMENT: 'payment',
      REVIEW: 'review',
      SYSTEM: 'system'
    };

    this.relatedTypes = {
      JOB_POST: 'job_post',
      FAVORITE: 'favorite',
      BOOKING: 'booking',
      PAYMENT: 'payment',
      REVIEW: 'review'
    };
  }

  /**
   * Create a new notification in the database
   * @param {Object} notificationData - The notification data
   * @returns {Promise<number>} The notification ID
   */
  async createNotification(notificationData) {
    try {
      const {
        userId,
        type,
        title,
        message,
        relatedType = null,
        relatedId = null,
        isRead = false
      } = notificationData;

      // Validate required fields
      if (!userId || !type || !title || !message) {
        throw new Error('Missing required notification fields');
      }

      const result = await executeQuery(`
        INSERT INTO notifications (
          user_id, type, title, message,
          related_type, related_id, is_read, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
      `, [userId, type, title, message, relatedType, relatedId, isRead]);

      console.log(`📬 Created notification: "${title}" for user ${userId} (ID: ${result.insertId})`);
      return result.insertId;
    } catch (error) {
      console.error('❌ Error creating notification:', error);
      throw error;
    }
  }

  /**
   * Create job expiry notification for provider
   * @param {Object} jobData - The job post data
   * @returns {Promise<number>} The notification ID
   */
  async createJobExpiredNotification(jobData) {
    return await this.createNotification({
      userId: jobData.provider_id,
      type: this.notificationTypes.JOB_EXPIRED,
      title: 'Job Post Expired & Deleted',
      message: `Your job post "${jobData.title}" has expired and been automatically deleted.`,
      relatedType: this.relatedTypes.JOB_POST,
      relatedId: jobData.listing_id
    });
  }

  /**
   * Create favorite expired notification for seeker
   * @param {Object} favoriteData - The favorite data
   * @returns {Promise<number>} The notification ID
   */
  async createFavoriteExpiredNotification(favoriteData) {
    return await this.createNotification({
      userId: favoriteData.user_id,
      type: this.notificationTypes.FAVORITE_EXPIRED,
      title: 'Favorited Job Post Expired',
      message: `The job post "${favoriteData.job_title}" that you added to your favorites has expired and has been automatically removed from your favorites.`,
      relatedType: this.relatedTypes.FAVORITE,
      relatedId: favoriteData.listing_id
    });
  }

  /**
   * Create bulk favorite expired notifications for multiple users
   * @param {Array} usersWithFavorites - Array of user data
   * @param {Object} jobData - The expired job data
   * @returns {Promise<Array>} Array of notification IDs
   */
  async createBulkFavoriteExpiredNotifications(usersWithFavorites, jobData) {
    const notificationIds = [];

    for (const user of usersWithFavorites) {
      try {
        const notificationId = await this.createFavoriteExpiredNotification({
          user_id: user.user_id,
          job_title: jobData.title,
          listing_id: jobData.listing_id
        });
        notificationIds.push(notificationId);

        console.log(`📬 Sent favorite expired notification to user ${user.user_id} for job: "${jobData.title}"`);
      } catch (error) {
        console.error(`❌ Error sending favorite expired notification to user ${user.user_id}:`, error);
      }
    }

    return notificationIds;
  }

  /**
   * Create job expiry warning notification
   * @param {Object} jobData - The job data
   * @param {string} warningType - The warning type (24_hour or 1_hour)
   * @returns {Promise<number>} The notification ID
   */
  async createJobExpiryWarningNotification(jobData, warningType) {
    const timeLeft = warningType === '24_hour' ? '24 hours' : '1 hour';
    const urgency = warningType === '1_hour' ? 'URGENT: ' : '';
    const expiryDate = new Date(jobData.expiry_datetime).toLocaleString();

    return await this.createNotification({
      userId: jobData.provider_id,
      type: `job_expiry_${warningType}`,
      title: `${urgency}Job Post Expiring Soon`,
      message: `Your job post "${jobData.title}" will expire in ${timeLeft} (${expiryDate}). It will be automatically deleted when it expires.`,
      relatedType: this.relatedTypes.JOB_POST,
      relatedId: jobData.listing_id
    });
  }

  /**
   * Get notifications for a user
   * @param {number} userId - The user ID
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of notifications
   */
  async getUserNotifications(userId, options = {}) {
    try {
      const {
        limit = 20,
        offset = 0,
        unreadOnly = false,
        type = null
      } = options;

      let whereClause = 'WHERE user_id = ?';
      let queryParams = [userId];

      if (unreadOnly) {
        whereClause += ' AND is_read = FALSE';
      }

      if (type) {
        whereClause += ' AND type = ?';
        queryParams.push(type);
      }

      const notifications = await executeQuery(`
        SELECT
          notification_id as id, type, title, message,
          related_type as reference_type, related_id as reference_id,
          is_read, created_at, read_at as updated_at
        FROM notifications
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
      `, queryParams);

      return notifications;
    } catch (error) {
      console.error('❌ Error getting user notifications:', error);
      throw error;
    }
  }

  /**
   * Get notification statistics for a user
   * @param {number} userId - The user ID
   * @returns {Promise<Object>} Notification statistics
   */
  async getUserNotificationStats(userId) {
    try {
      const [stats] = await executeQuery(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN is_read = FALSE THEN 1 ELSE 0 END) as unread,
          SUM(CASE WHEN type LIKE 'job_expiry%' THEN 1 ELSE 0 END) as expiry_warnings,
          SUM(CASE WHEN type = 'job_expired' THEN 1 ELSE 0 END) as expired_posts,
          SUM(CASE WHEN type = 'favorite_expired' THEN 1 ELSE 0 END) as expired_favorites,
          SUM(CASE WHEN type = 'booking' THEN 1 ELSE 0 END) as bookings,
          SUM(CASE WHEN type = 'payment' THEN 1 ELSE 0 END) as payments,
          SUM(CASE WHEN type = 'review' THEN 1 ELSE 0 END) as reviews,
          SUM(CASE WHEN type = 'system' THEN 1 ELSE 0 END) as system
        FROM notifications
        WHERE user_id = ?
      `, [userId]);

      return {
        total: parseInt(stats.total) || 0,
        unread: parseInt(stats.unread) || 0,
        expiry_warnings: parseInt(stats.expiry_warnings) || 0,
        expired_posts: parseInt(stats.expired_posts) || 0,
        expired_favorites: parseInt(stats.expired_favorites) || 0,
        bookings: parseInt(stats.bookings) || 0,
        payments: parseInt(stats.payments) || 0,
        reviews: parseInt(stats.reviews) || 0,
        system: parseInt(stats.system) || 0
      };
    } catch (error) {
      console.error('❌ Error getting notification stats:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   * @param {number} notificationId - The notification ID
   * @param {number} userId - The user ID (for security)
   * @returns {Promise<boolean>} Success status
   */
  async markAsRead(notificationId, userId) {
    try {
      // Verify notification belongs to user
      const [notification] = await executeQuery(
        'SELECT user_id FROM notifications WHERE notification_id = ?',
        [notificationId]
      );

      if (!notification || notification.user_id !== userId) {
        throw new Error('Notification not found or access denied');
      }

      await executeQuery(
        'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE notification_id = ?',
        [notificationId]
      );

      console.log(`✅ Marked notification ${notificationId} as read for user ${userId}`);
      return true;
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   * @param {number} userId - The user ID
   * @returns {Promise<number>} Number of notifications marked as read
   */
  async markAllAsRead(userId) {
    try {
      const result = await executeQuery(
        'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = ? AND is_read = FALSE',
        [userId]
      );

      console.log(`✅ Marked ${result.affectedRows} notifications as read for user ${userId}`);
      return result.affectedRows;
    } catch (error) {
      console.error('❌ Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Delete a notification
   * @param {number} notificationId - The notification ID
   * @param {number} userId - The user ID (for security)
   * @returns {Promise<boolean>} Success status
   */
  async deleteNotification(notificationId, userId) {
    try {
      // Verify notification belongs to user
      const [notification] = await executeQuery(
        'SELECT user_id FROM notifications WHERE notification_id = ?',
        [notificationId]
      );

      if (!notification || notification.user_id !== userId) {
        throw new Error('Notification not found or access denied');
      }

      await executeQuery('DELETE FROM notifications WHERE notification_id = ?', [notificationId]);

      console.log(`🗑️ Deleted notification ${notificationId} for user ${userId}`);
      return true;
    } catch (error) {
      console.error('❌ Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Create a test favorite expired notification (for testing purposes)
   * @param {number} userId - The user ID
   * @param {string} jobTitle - The job title
   * @param {number} listingId - The listing ID
   * @returns {Promise<number>} The notification ID
   */
  async createTestFavoriteExpiredNotification(userId, jobTitle = 'Test Job Post', listingId = 999) {
    console.log(`🧪 Creating test favorite expired notification for user ${userId}`);

    return await this.createNotification({
      userId: userId,
      type: this.notificationTypes.FAVORITE_EXPIRED,
      title: 'Favorited Job Post Expired (TEST)',
      message: `The job post "${jobTitle}" that you added to your favorites has expired and has been automatically removed from your favorites. (This is a test notification)`,
      relatedType: this.relatedTypes.FAVORITE,
      relatedId: listingId
    });
  }
}

module.exports = new NotificationManager();