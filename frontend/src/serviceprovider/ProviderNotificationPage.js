import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './ProviderNotifications.css';

const ProviderNotificationPage = ({ dashboardData, dashboardService, updateDashboardData }) => {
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

  // Watch for changes in dashboardData.notifications
  useEffect(() => {
    if (dashboardData.notifications !== undefined) {
      setNotifications(dashboardData.notifications);
      setUnreadCount(dashboardData.notifications.filter(n => !n.is_read).length);
    }
  }, [dashboardData.notifications]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      // Use only real notifications from dashboardService or dashboardData
      if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
        const fetchedNotifications = await dashboardService.fetchNotifications();
        setNotifications(fetchedNotifications || []);
        setUnreadCount((fetchedNotifications || []).filter(n => !n.is_read).length);
      } else if (dashboardData.notifications) {
        setNotifications(dashboardData.notifications);
        setUnreadCount(dashboardData.notifications.filter(n => !n.is_read).length);
      } else {
        // No notifications available - empty state
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
      // On error, use empty state instead of mock data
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
        // Update state to mark notification as read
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
          // Mark as read when viewed (avoid recursive call)
          if (!notification.is_read) {
            try {
              await dashboardService?.markNotificationAsRead(notificationId);
              // Update state directly without recursive call
              setNotifications(prev =>
                prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
              );
              setUnreadCount(prev => Math.max(0, prev - 1));
              // Update the selected notification as well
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
      'payment': '💰',
      'review': '⭐',
      'system': '⚙️',
      'message': '💬',
      'job_expiry_24_hour': '⏰',
      'job_expiry_1_hour': '🚨',
      'job_expired': '❌'
    };
    return icons[type] || '🔔';
  };

  // Enhanced search functionality with debounce and multiple field search
  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setCurrentPage(1); // Reset to first page when searching
  }, []);

  const handleSearchSubmit = useCallback((e) => {
    e.preventDefault();
    // Search is handled in real-time, but this allows form submission
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchTerm('');
    setCurrentPage(1);
  }, []);

  // Enhanced notification click handler
  const handleNotificationClick = useCallback((notification, e) => {
    // Don't trigger if clicking on action buttons
    if (e.target.closest('.notification-actions')) {
      return;
    }

    // Always show details when notification card is clicked
    handleNotificationAction(notification.id, 'view');
  }, [handleNotificationAction]);

  // Enhanced filtering with memoization for better performance
  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      // Filter by type
      if (filter !== 'all' && notification.type !== filter) return false;

      // Enhanced search functionality
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const searchFields = [
          notification.message?.toLowerCase() || '',
          notification.title?.toLowerCase() || '',
          notification.type?.toLowerCase().replace(/_/g, ' ') || '',
          getDefaultTitle(notification.type)?.toLowerCase() || ''
        ];

        // Check if any field contains the search term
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
      <div className="provider-notifications">
        <div className="notifications-loading">
          <div className="loading-spinner"></div>
          <div className="loading-text">Loading notifications...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="provider-notifications">
      {/* Header Section */}
      <div className="notifications-header-section">
        <div className="notifications-header-content">
          <div className="notifications-title-section">
            <div className="notifications-main-icon">
              🔔
            </div>
            <div className="notifications-title-content">
              <h1>Notifications</h1>
              <p className="notifications-subtitle">
                You have {unreadCount} new notifications.
              </p>
            </div>
          </div>
          <div className="notifications-header-actions">
            <form className="search-box" onSubmit={handleSearchSubmit}>
              <span className="search-icon">🔍</span>
              <input
                type="text"
                className="search-input"
                placeholder="Search notifications by title, message, or type..."
                value={searchTerm}
                onChange={handleSearchChange}
              />
              <button
                type="submit"
                className="search-button"
                disabled={!searchTerm.trim()}
              >
                Search
              </button>
              {searchTerm && (
                <button
                  type="button"
                  className="search-button"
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

      <div className="notifications-main-content">
        {/* Notifications List */}
        <div className="notifications-list-container">
          <div className="notifications-list-header">
            <div className="list-header-content">
              <h3 className="list-title">Recent Notifications</h3>
              <span className="list-meta">
                {searchTerm ? (
                  <>Found {filteredNotifications.length} results for "{searchTerm}"</>
                ) : (
                  <>Showing {startIndex + 1}-{Math.min(startIndex + notificationsPerPage, filteredNotifications.length)} of {filteredNotifications.length}</>
                )}
              </span>
            </div>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="notifications-empty-state">
              <div className="notifications-empty-state-content">
                <div className="empty-state-icon">📭</div>
                <h3 className="empty-state-title">
                  {searchTerm ? 'No notifications found' : 'No notifications'}
                </h3>
                <p className="empty-state-description">
                  {searchTerm
                    ? `No notifications match "${searchTerm}". Try adjusting your search terms.`
                    : filter !== 'all'
                    ? 'Try adjusting your filter criteria'
                    : 'When you have new bookings, payments, or job expiry alerts, they\'ll appear here.'
                  }
                </p>
                {(searchTerm || filter !== 'all') && (
                  <button
                    className="empty-state-action"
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
              <div className="notifications-list">
                {paginatedNotifications.map((notification) => {
                  const isRead = notification.is_read;
                  const classes = `notification-item ${notification.type} ${!isRead ? 'unread' : 'read'}`;
                  console.log(`Notification ${notification.id}: is_read=${isRead}, classes="${classes}"`);

                  return (
                  <div
                    key={notification.id}
                    className={classes}
                    onClick={(e) => handleNotificationClick(notification, e)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="notification-type-icon">
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="notification-main-content">
                      <div className="notification-header">
                        <h4 className="notification-title">
                          {notification.title || getDefaultTitle(notification.type)}
                        </h4>
                        <span className="notification-timestamp">
                          {notification.time}
                        </span>
                      </div>

                      <p className="notification-message">
                        {notification.message}
                      </p>
                    </div>

                    <div className="notification-actions">
                      {!notification.is_read && (
                        <button
                          className="notification-action-btn primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNotificationAction(notification.id, 'markRead');
                          }}
                        >
                          Mark Read
                        </button>
                      )}
                      <button
                        className="notification-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNotificationAction(notification.id, 'view');
                        }}
                      >
                        View
                      </button>
                      <button
                        className="notification-action-btn danger"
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
                <div className="notifications-pagination">
                  <div className="notifications-pagination-content">
                    <div className="pagination-info">
                      Page {currentPage} of {totalPages}
                    </div>
                    <div className="pagination-controls">
                      <button
                        className="pagination-btn"
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                      >
                        First
                      </button>
                      <button
                        className="pagination-btn"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </button>
                      <button
                        className="pagination-btn"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                      <button
                        className="pagination-btn"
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
          <div className="notification-modal-overlay" onClick={() => setViewModalOpen(false)}>
            <div className="notification-modal" onClick={(e) => e.stopPropagation()}>
              <div className="notification-modal-header">
                <h3>Notification Details</h3>
                <button
                  className="notification-modal-close"
                  onClick={() => setViewModalOpen(false)}
                >
                  ×
                </button>
              </div>
              <div className="notification-modal-content">
                <div className="notification-modal-type">
                  <span className={`notification-type-badge modal-badge ${selectedNotification.type}`}>
                    {selectedNotification.type.replace(/_/g, ' ').toUpperCase()}
                  </span>
                  <span className="notification-modal-time">
                    {selectedNotification.time}
                  </span>
                </div>
                <h4 className="notification-modal-title">
                  {selectedNotification.title || getDefaultTitle(selectedNotification.type)}
                </h4>
                <p className="notification-modal-message">
                  {selectedNotification.message}
                </p>
                {selectedNotification.reference_type && (
                  <div className="notification-modal-reference">
                    <strong>Related to:</strong> {selectedNotification.reference_type} #{selectedNotification.reference_id}
                  </div>
                )}
              </div>
              <div className="notification-modal-actions">
                {!selectedNotification.is_read && (
                  <button
                    className="notification-modal-btn primary"
                    onClick={() => {
                      handleNotificationAction(selectedNotification.id, 'markRead');
                      setViewModalOpen(false);
                    }}
                  >
                    Mark as Read
                  </button>
                )}
                <button
                  className="notification-modal-btn danger"
                  onClick={() => {
                    handleNotificationAction(selectedNotification.id, 'delete');
                    setViewModalOpen(false);
                  }}
                >
                  Delete
                </button>
                <button
                  className="notification-modal-btn"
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

const getDefaultTitle = (type) => {
  const titles = {
    'job_expiry_24_hour': 'Job Post Expiring Soon',
    'job_expiry_1_hour': 'URGENT: Job Post Expiring',
    'job_expired': 'Job Post Expired',
    'booking': 'New Booking',
    'payment': 'Payment Received',
    'review': 'New Review',
    'system': 'System Notification',
    'message': 'New Message'
  };
  return titles[type] || 'Notification';
};

// Mock data for fallback
const mockNotifications = [
  {
    id: 1,
    type: 'job_expiry_24_hour',
    title: 'Job Post Expiring Soon',
    message: 'Your job post "Web Development Project" will expire in 24 hours. It will be automatically deleted when it expires.',
    time: '2 hours ago',
    is_read: false,
    reference_type: 'job_post',
    reference_id: 8
  },
  {
    id: 2,
    type: 'job_expiry_1_hour',
    title: 'URGENT: Job Post Expiring',
    message: 'Your job post "Mobile App Design" will expire in 1 hour. It will be automatically deleted when it expires.',
    time: '45 minutes ago',
    is_read: false,
    reference_type: 'job_post',
    reference_id: 12
  },
  {
    id: 3,
    type: 'job_expired',
    title: 'Job Post Expired & Deleted',
    message: 'Your job post "Logo Design Project" has expired and been automatically deleted.',
    time: '1 day ago',
    is_read: true,
    reference_type: 'job_post',
    reference_id: 15
  },
  {
    id: 4,
    type: 'booking',
    title: 'New Booking Request',
    message: 'You have received a new booking request for "Web Development" from John Doe.',
    time: '3 hours ago',
    is_read: false,
    reference_type: 'booking',
    reference_id: 23
  },
  {
    id: 5,
    type: 'payment',
    title: 'Payment Received',
    message: 'Payment of ₱5,000 has been received for completed project "E-commerce Website".',
    time: '1 day ago',
    is_read: true,
    reference_type: 'payment',
    reference_id: 45
  },
  {
    id: 6,
    type: 'review',
    title: 'New Review Received',
    message: 'Maria Santos left a 5-star review for your "Graphic Design" service.',
    time: '2 days ago',
    is_read: false,
    reference_type: 'review',
    reference_id: 67
  },
  {
    id: 7,
    type: 'system',
    title: 'Profile Verification Complete',
    message: 'Your profile verification has been completed successfully. You can now receive bookings.',
    time: '3 days ago',
    is_read: true,
    reference_type: 'user',
    reference_id: 2
  }
];

export default ProviderNotificationPage;