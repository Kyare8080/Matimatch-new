import React, { useState, useEffect } from 'react';
import './NotificationsPage.css';

export default function NotificationsPage({ user, dashboardService, adminService }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, read
  const [error, setError] = useState('');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      // Mock notifications for now - replace with real API call
      const mockNotifications = [
        {
          id: 1,
          type: 'user_registration',
          title: 'New User Registration',
          message: 'A new service provider has registered: John Doe',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          read: false,
          priority: 'medium',
          icon: '👤'
        },
        {
          id: 2,
          type: 'verification_request',
          title: 'Verification Request',
          message: 'Service provider Maria Santos submitted documents for verification',
          timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
          read: false,
          priority: 'high',
          icon: '✅'
        },
        {
          id: 3,
          type: 'report',
          title: 'User Report',
          message: 'User reported inappropriate behavior from service provider',
          timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
          read: true,
          priority: 'high',
          icon: '🚨'
        },
        {
          id: 4,
          type: 'system',
          title: 'System Update',
          message: 'Database backup completed successfully',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
          read: true,
          priority: 'low',
          icon: '⚙️'
        },
        {
          id: 5,
          type: 'booking',
          title: 'High Booking Activity',
          message: 'Unusual spike in bookings detected in cleaning services category',
          timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
          read: false,
          priority: 'medium',
          icon: '📈'
        }
      ];

      setNotifications(mockNotifications);
    } catch (error) {
      setError('Failed to load notifications');
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      // Update local state
      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId
            ? { ...notif, read: true }
            : notif
        )
      );

      // TODO: Make API call to mark as read
      // await dashboardService.makeRequest(`/admin/notifications/${notificationId}/read`, { method: 'PUT' });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      setNotifications(prev =>
        prev.map(notif => ({ ...notif, read: true }))
      );

      // TODO: Make API call to mark all as read
      // await dashboardService.makeRequest('/admin/notifications/mark-all-read', { method: 'PUT' });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      setNotifications(prev =>
        prev.filter(notif => notif.id !== notificationId)
      );

      // TODO: Make API call to delete notification
      // await dashboardService.makeRequest(`/admin/notifications/${notificationId}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getFilteredNotifications = () => {
    switch (filter) {
      case 'unread':
        return notifications.filter(notif => !notif.read);
      case 'read':
        return notifications.filter(notif => notif.read);
      default:
        return notifications;
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'high':
        return 'priority-high';
      case 'medium':
        return 'priority-medium';
      case 'low':
        return 'priority-low';
      default:
        return '';
    }
  };

  const filteredNotifications = getFilteredNotifications();
  const unreadCount = notifications.filter(notif => !notif.read).length;

  if (loading) {
    return (
      <div className="notifications-page">
        <div className="loading-spinner">Loading notifications...</div>
      </div>
    );
  }

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div className="notifications-title">
          <h2>Notifications</h2>
          {unreadCount > 0 && (
            <span className="unread-badge">{unreadCount} unread</span>
          )}
        </div>

        <div className="notifications-actions">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>

          {unreadCount > 0 && (
            <button
              className="btn btn-secondary"
              onClick={markAllAsRead}
            >
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="notifications-list">
        {filteredNotifications.length === 0 ? (
          <div className="no-notifications">
            <p>No notifications to display</p>
          </div>
        ) : (
          filteredNotifications.map(notification => (
            <div
              key={notification.id}
              className={`notification-item ${!notification.read ? 'unread' : ''} ${getPriorityClass(notification.priority)}`}
              onClick={() => !notification.read && markAsRead(notification.id)}
            >
              <div className="notification-icon">
                {notification.icon}
              </div>

              <div className="notification-content">
                <div className="notification-header">
                  <h4 className="notification-title">{notification.title}</h4>
                  <span className="notification-time">
                    {formatTimestamp(notification.timestamp)}
                  </span>
                </div>

                <p className="notification-message">{notification.message}</p>

                <div className="notification-meta">
                  <span className={`notification-priority ${getPriorityClass(notification.priority)}`}>
                    {notification.priority} priority
                  </span>
                  {!notification.read && (
                    <span className="notification-status">NEW</span>
                  )}
                </div>
              </div>

              <div className="notification-actions">
                {!notification.read && (
                  <button
                    className="btn-icon mark-read"
                    onClick={(e) => {
                      e.stopPropagation();
                      markAsRead(notification.id);
                    }}
                    title="Mark as read"
                  >
                    ✓
                  </button>
                )}

                <button
                  className="btn-icon delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNotification(notification.id);
                  }}
                  title="Delete notification"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}