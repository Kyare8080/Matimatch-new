import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './SeekerNotifications.css';

const SeekerNotificationsPage = ({ dashboardData, dashboardService, updateDashboardData }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNotifications, setSelectedNotifications] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);

  const notificationsPerPage = 10;

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
        const fetchedNotifications = await dashboardService.fetchNotifications();
        setNotifications(fetchedNotifications);
        setUnreadCount(fetchedNotifications.filter(n => !n.is_read).length);
      } else {
        // No dashboard service available, show empty state
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationAction = async (notificationId, action) => {
    try {
      if (action === 'markRead') {
        await dashboardService?.markNotificationAsRead(notificationId);
        setNotifications(prev =>
          prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));

        // Update main dashboard data to refresh badge
        if (updateDashboardData) {
          updateDashboardData(prev => ({
            ...prev,
            notifications: prev.notifications.map(n =>
              n.id === notificationId ? { ...n, is_read: true } : n
            )
          }));
        }

        console.log(`Notification ${notificationId} marked as read`);
      } else if (action === 'markAllRead') {
        await dashboardService?.markAllNotificationsAsRead();
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);

        // Update main dashboard data to refresh badge
        if (updateDashboardData) {
          updateDashboardData(prev => ({
            ...prev,
            notifications: prev.notifications.map(n => ({ ...n, is_read: true }))
          }));
        }
      } else if (action === 'delete') {
        await dashboardService?.deleteNotification(notificationId);
        const deletedNotification = notifications.find(n => n.id === notificationId);
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        if (deletedNotification && !deletedNotification.is_read) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }

        // Update main dashboard data to refresh badge
        if (updateDashboardData) {
          updateDashboardData(prev => ({
            ...prev,
            notifications: prev.notifications.filter(n => n.id !== notificationId)
          }));
        }
      } else if (action === 'view') {
        const notification = notifications.find(n => n.id === notificationId);
        if (notification) {
          setSelectedNotification(notification);
          setViewModalOpen(true);
          if (!notification.is_read) {
            try {
              await dashboardService?.markNotificationAsRead(notificationId);
              setNotifications(prev =>
                prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
              );
              setUnreadCount(prev => Math.max(0, prev - 1));
              setSelectedNotification(prev => ({ ...prev, is_read: true }));

              // Update main dashboard data to refresh badge
              if (updateDashboardData) {
                updateDashboardData(prev => ({
                  ...prev,
                  notifications: prev.notifications.map(n =>
                    n.id === notificationId ? { ...n, is_read: true } : n
                  )
                }));
              }
            } catch (error) {
              console.error('Error marking notification as read during view:', error);
            }
          }
        }
      }
    } catch (error) {
      console.error(`Error performing notification ${action}:`, error);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedNotifications.length === 0) return;

    try {
      if (action === 'markRead') {
        for (const id of selectedNotifications) {
          await handleNotificationAction(id, 'markRead');
        }
      } else if (action === 'delete') {
        for (const id of selectedNotifications) {
          await handleNotificationAction(id, 'delete');
        }
      }
      setSelectedNotifications([]);
    } catch (error) {
      console.error('Error performing bulk action:', error);
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      'booking': '📅',
      'message': '💬',
      'service': '🔧',
      'payment': '💳',
      'review': '⭐',
      'system': '⚙️',
      'provider_response': '📝'
    };
    return icons[type] || '🔔';
  };

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleSearchSubmit = useCallback((e) => {
    e.preventDefault();
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchTerm('');
    setCurrentPage(1);
  }, []);

  const handleNotificationClick = useCallback((notification, e) => {
    if (e.target.closest('.seeker-notification-actions')) {
      return;
    }

    // Open the notification details modal when clicked
    handleNotificationAction(notification.id, 'view');
  }, [handleNotificationAction]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      if (filter !== 'all' && notification.type !== filter) return false;

      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const searchFields = [
          notification.message?.toLowerCase() || '',
          notification.title?.toLowerCase() || '',
          notification.type?.toLowerCase().replace(/_/g, ' ') || '',
          getSeekerDefaultTitle(notification.type)?.toLowerCase() || ''
        ];

        const matchesSearch = searchFields.some(field =>
          field.includes(searchLower)
        );

        if (!matchesSearch) return false;
      }

      return true;
    });
  }, [notifications, filter, searchTerm]);

  const totalPages = Math.ceil(filteredNotifications.length / notificationsPerPage);
  const startIndex = (currentPage - 1) * notificationsPerPage;
  const paginatedNotifications = filteredNotifications.slice(startIndex, startIndex + notificationsPerPage);

  if (loading) {
    return (
      <div className="seeker-notifications">
        <div className="seeker-notifications-loading">
          <div className="seeker-loading-spinner"></div>
          <div className="seeker-loading-text">Loading notifications...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="seeker-notifications">
      {/* Header Section */}
      <div className="seeker-notifications-header-section">
        <div className="seeker-notifications-header-content">
          <div className="seeker-notifications-title-section">
            <div className="seeker-notifications-main-icon">
              🔔
            </div>
            <div className="seeker-notifications-title-content">
              <h1>Notifications</h1>
              <p className="seeker-notifications-subtitle">
                You have {unreadCount} new notifications.
              </p>
            </div>
          </div>
          <div className="seeker-notifications-header-actions">
            <form className="seeker-search-box" onSubmit={handleSearchSubmit}>
              <span className="seeker-search-icon">🔍</span>
              <input
                type="text"
                className="seeker-search-input"
                placeholder="Search notifications by title, message, or type..."
                value={searchTerm}
                onChange={handleSearchChange}
              />
              <button
                type="submit"
                className="seeker-search-button"
                disabled={!searchTerm.trim()}
              >
                Search
              </button>
              {searchTerm && (
                <button
                  type="button"
                  className="seeker-search-button"
                  onClick={clearSearch}
                  style={{ marginLeft: '8px', background: 'rgba(239, 68, 68, 0.2)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                >
                  Clear
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      <div className="seeker-notifications-main-content">
        {/* Notifications List */}
        <div className="seeker-notifications-list-container">
          <div className="seeker-notifications-list-header">
            <div className="seeker-list-header-content">
              <h3 className="seeker-list-title">Recent Notifications</h3>
              <span className="seeker-list-meta">
                {searchTerm ? (
                  <>Found {filteredNotifications.length} results for "{searchTerm}"</>
                ) : (
                  <>Showing {startIndex + 1}-{Math.min(startIndex + notificationsPerPage, filteredNotifications.length)} of {filteredNotifications.length}</>
                )}
              </span>
            </div>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="seeker-notifications-empty-state">
              <div className="seeker-notifications-empty-state-content">
                <div className="seeker-empty-state-icon">📭</div>
                <h3 className="seeker-empty-state-title">
                  {searchTerm ? 'No notifications found' : 'No notifications'}
                </h3>
                <p className="seeker-empty-state-description">
                  {searchTerm
                    ? `No notifications match "${searchTerm}". Try adjusting your search terms.`
                    : filter !== 'all'
                    ? 'Try adjusting your filter criteria'
                    : 'When you have new bookings, messages, or service updates, they\'ll appear here.'
                  }
                </p>
                {(searchTerm || filter !== 'all') && (
                  <button
                    className="seeker-empty-state-action"
                    onClick={() => {
                      setSearchTerm('');
                      setFilter('all');
                      setCurrentPage(1);
                    }}
                  >
                    <span>🔄</span>
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="seeker-notifications-list">
                {paginatedNotifications.map((notification) => {
                  const isRead = notification.is_read;
                  const classes = `seeker-notification-item ${notification.type} ${!isRead ? 'unread' : 'read'}`;

                  return (
                  <div
                    key={notification.id}
                    className={classes}
                    onClick={(e) => handleNotificationClick(notification, e)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="seeker-notification-type-icon">
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="seeker-notification-main-content">
                      <div className="seeker-notification-header">
                        <h4 className="seeker-notification-title">
                          {notification.title || getSeekerDefaultTitle(notification.type)}
                        </h4>
                        <span className="seeker-notification-timestamp">
                          {notification.time}
                        </span>
                      </div>

                      <p className="seeker-notification-message">
                        {notification.message}
                      </p>
                    </div>

                    <div className="seeker-notification-actions">
                      {!notification.is_read && (
                        <button
                          className="seeker-notification-action-btn primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNotificationAction(notification.id, 'markRead');
                          }}
                        >
                          Mark Read
                        </button>
                      )}
                      <button
                        className="seeker-notification-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNotificationAction(notification.id, 'view');
                        }}
                      >
                        View
                      </button>
                      <button
                        className="seeker-notification-action-btn danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNotificationAction(notification.id, 'delete');
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="seeker-notifications-pagination">
                  <div className="seeker-notifications-pagination-content">
                    <div className="seeker-pagination-info">
                      Page {currentPage} of {totalPages}
                    </div>
                    <div className="seeker-pagination-controls">
                      <button
                        className="seeker-pagination-btn"
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                      >
                        First
                      </button>
                      <button
                        className="seeker-pagination-btn"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </button>
                      <button
                        className="seeker-pagination-btn"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                      <button
                        className="seeker-pagination-btn"
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                      >
                        Last
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* View Notification Modal */}
        {viewModalOpen && selectedNotification && (
          <div className="seeker-notification-modal-overlay" onClick={() => setViewModalOpen(false)}>
            <div className="seeker-notification-modal" onClick={(e) => e.stopPropagation()}>
              <div className="seeker-notification-modal-header">
                <h3>Notification Details</h3>
                <button
                  className="seeker-notification-modal-close"
                  onClick={() => setViewModalOpen(false)}
                >
                  ×
                </button>
              </div>
              <div className="seeker-notification-modal-content">
                <div className="seeker-notification-modal-type">
                  <span className={`seeker-notification-type-badge seeker-modal-badge ${selectedNotification.type}`}>
                    {selectedNotification.type.replace(/_/g, ' ').toUpperCase()}
                  </span>
                  <span className="seeker-notification-modal-time">
                    {selectedNotification.time}
                  </span>
                </div>
                <h4 className="seeker-notification-modal-title">
                  {selectedNotification.title || getSeekerDefaultTitle(selectedNotification.type)}
                </h4>
                <p className="seeker-notification-modal-message">
                  {selectedNotification.message}
                </p>
                {selectedNotification.reference_type && (
                  <div className="seeker-notification-modal-reference">
                    <strong>Related to:</strong> {selectedNotification.reference_type} #{selectedNotification.reference_id}
                  </div>
                )}
              </div>
              <div className="seeker-notification-modal-actions">
                {!selectedNotification.is_read && (
                  <button
                    className="seeker-notification-modal-btn primary"
                    onClick={() => {
                      handleNotificationAction(selectedNotification.id, 'markRead');
                      setViewModalOpen(false);
                    }}
                  >
                    Mark as Read
                  </button>
                )}
                <button
                  className="seeker-notification-modal-btn danger"
                  onClick={() => {
                    handleNotificationAction(selectedNotification.id, 'delete');
                    setViewModalOpen(false);
                  }}
                >
                  Delete
                </button>
                <button
                  className="seeker-notification-modal-btn"
                  onClick={() => setViewModalOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const getSeekerDefaultTitle = (type) => {
  const titles = {
    'booking': 'Booking Update',
    'message': 'New Message',
    'service': 'Service Update',
    'payment': 'Payment Notification',
    'review': 'Review Reminder',
    'system': 'System Notification',
    'provider_response': 'Provider Response',
    'favorite_expired': 'Favorite Job Post Expired',
    'job_expiry': 'Job Post Expiry Warning',
    'job_expired': 'Job Post Expired'
  };
  return titles[type] || 'Notification';
};


export default SeekerNotificationsPage;