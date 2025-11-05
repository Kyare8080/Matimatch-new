const express = require('express');
const { executeQuery } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const notificationManager = require('../services/NotificationManager');
const router = express.Router();

// Get user notifications
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 20, unread_only = false } = req.query;

    let whereClause = 'WHERE user_id = ?';
    let queryParams = [userId];

    if (unread_only === 'true') {
      whereClause += ' AND is_read = FALSE';
    }

    const offset = (page - 1) * limit;

    const query = `
      SELECT
        notification_id as id, type, title, message, related_type as reference_type, related_id as reference_id,
        is_read, created_at, read_at as updated_at
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;

    const notifications = await executeQuery(query, queryParams);

    // Get unread count
    const unreadCountQuery = `
      SELECT COUNT(*) as unread_count
      FROM notifications
      WHERE user_id = ? AND is_read = FALSE
    `;
    const [{ unread_count }] = await executeQuery(unreadCountQuery, [userId]);

    res.json({
      success: true,
      data: {
        notifications,
        unread_count,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: notifications.length
        }
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      error: error.message
    });
  }
});

// Mark notification as read
router.patch('/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Verify notification belongs to user
    const notificationCheck = await executeQuery(
      'SELECT user_id FROM notifications WHERE notification_id = ?',
      [id]
    );

    if (notificationCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    if (notificationCheck[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await executeQuery(
      'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE notification_id = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
      error: error.message
    });
  }
});

// Mark all notifications as read
router.patch('/notifications/mark-all-read', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    await executeQuery(
      'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = ? AND is_read = FALSE',
      [userId]
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read',
      error: error.message
    });
  }
});

// Delete notification
router.delete('/notifications/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Verify notification belongs to user
    const notificationCheck = await executeQuery(
      'SELECT user_id FROM notifications WHERE notification_id = ?',
      [id]
    );

    if (notificationCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    if (notificationCheck[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await executeQuery('DELETE FROM notifications WHERE notification_id = ?', [id]);

    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification',
      error: error.message
    });
  }
});

// Get notification statistics
router.get('/notifications/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const statsQuery = `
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
    `;

    const [stats] = await executeQuery(statsQuery, [userId]);

    res.json({
      success: true,
      data: {
        total: parseInt(stats.total) || 0,
        unread: parseInt(stats.unread) || 0,
        expiry_warnings: parseInt(stats.expiry_warnings) || 0,
        expired_posts: parseInt(stats.expired_posts) || 0,
        expired_favorites: parseInt(stats.expired_favorites) || 0,
        bookings: parseInt(stats.bookings) || 0,
        payments: parseInt(stats.payments) || 0,
        reviews: parseInt(stats.reviews) || 0,
        system: parseInt(stats.system) || 0
      }
    });
  } catch (error) {
    console.error('Error fetching notification stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification statistics',
      error: error.message
    });
  }
});

module.exports = router;