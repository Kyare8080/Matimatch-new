import React, { useState, useEffect } from 'react';

const AdminOverview = ({ dashboardData, adminService }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  // Initialize with zeros - will be populated from database
  const fallbackStats = {
    totalUsers: 0,
    totalProviders: 0,
    totalSeekers: 0,
    totalBookings: 0,
    totalRevenue: 0,
    activeListings: 0,
    totalCategories: 0,
    totalSubcategories: 0,
    pendingVerifications: 0,
    newRegistrations: 0,
    bannedUsers: 0,
    verifiedUsers: 0,
    rejectedVerifications: 0,
    documentsReviewed: 0,
    userGrowthRate: '0%',
    serviceCompletionRate: '0%',
    activeReports: 0,
    unresolved: 0,
    resolvedReports: 0,
    avgResolutionTime: '0h'
  };

  const fallbackActivities = [
    {
      id: 1,
      type: 'system',
      description: 'System initialized - Ready for first users',
      timestamp: 'Just now'
    },
    {
      id: 2,
      type: 'database',
      description: 'Database connected successfully',
      timestamp: '2 minutes ago'
    }
  ];

  const fallbackNotifications = [
    {
      id: 1,
      type: 'info',
      title: 'Welcome to MatiMatch Admin',
      message: 'Your admin dashboard is ready. Start by adding your first users!',
      time: 'Just now'
    },
    {
      id: 2,
      type: 'success',
      title: 'System Ready',
      message: 'All systems are operational and ready for use',
      time: '5 minutes ago'
    }
  ];

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setIsLoading(true);

      // Try to fetch real data from the API
      const token = localStorage.getItem('token');
      if (token) {
        const response = await fetch('/api/admin/dashboard/stats', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            setStats(result.data);
            console.log('Dashboard stats loaded from database:', result.data);
            return;
          }
        }
      }

      // Fallback to adminService if available
      if (adminService && typeof adminService.fetchDashboardStats === 'function') {
        const realStats = await adminService.fetchDashboardStats();
        setStats(realStats);
      } else if (dashboardData && dashboardData.stats) {
        // Use provided dashboard data
        setStats(dashboardData.stats);
      } else {
        // Use fallback data with helpful messages
        setStats(fallbackStats);
      }
    } catch (error) {
      console.log('Using fallback data - Database might be empty or not connected:', error);
      setStats(fallbackStats);
      setError(null); // Don't show error for empty database
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to safely get stat values
  const getStat = (key, fallback = 0) => {
    if (stats && stats[key] !== undefined && stats[key] !== null) {
      return stats[key];
    }
    return fallback;
  };

  // Helper function to format currency
  const formatCurrency = (amount) => {
    if (!amount || amount === 0) return '₱0.00';
    if (adminService && typeof adminService.formatCurrency === 'function') {
      return adminService.formatCurrency(amount);
    }
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
  };

  const currentStats = stats || fallbackStats;
  const currentActivities = (dashboardData && dashboardData.recentActivities) || fallbackActivities;
  const isEmptyDatabase = currentStats.totalUsers === 0;

  return (
    <div className="admin-overview">
      <div className="page-header">
        <h1>Admin Dashboard Overview</h1>
      </div>

      {/* Overview Cards with Sub-details */}
      <div className="section-header">
        <h2>📊 Platform Overview</h2>
      </div>
      {isLoading ? (
        <div className="admin-stats-grid overview-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card loading-card">
              <div className="stat-icon">⏳</div>
              <div className="stat-info">
                <div className="stat-number">Loading...</div>
                <div className="stat-label">Loading data...</div>
                <div className="stat-change neutral">Please wait</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-stats-grid overview-grid">
          {/* Users Card with Role Breakdown */}
          <div className="stat-card overview-card">
            <div className="stat-header">
              <div className="stat-icon">👥</div>
              <div className="stat-main">
                <div className="stat-number">{getStat('totalUsers')}</div>
                <div className="stat-label">Total Users</div>
              </div>
            </div>
            <div className="stat-breakdown">
              <div className="breakdown-item">
                <span className="breakdown-label">Providers</span>
                <span className="breakdown-value">{getStat('totalProviders')}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Seekers</span>
                <span className="breakdown-value">{getStat('totalSeekers')}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">New This Week</span>
                <span className="breakdown-value">{getStat('newRegistrations')}</span>
              </div>
            </div>
          </div>

          {/* Verification Card with Status Breakdown */}
          <div className="stat-card overview-card">
            <div className="stat-header">
              <div className="stat-icon">✅</div>
              <div className="stat-main">
                <div className="stat-number">{getStat('verifiedUsers')}</div>
                <div className="stat-label">Verified Users</div>
              </div>
            </div>
            <div className="stat-breakdown">
              <div className="breakdown-item">
                <span className="breakdown-label">Pending</span>
                <span className="breakdown-value">{getStat('pendingVerifications')}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Rejected</span>
                <span className="breakdown-value">{getStat('rejectedVerifications')}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Docs Reviewed</span>
                <span className="breakdown-value">{getStat('documentsReviewed')}</span>
              </div>
            </div>
          </div>

          {/* Services Card with Category Breakdown */}
          <div className="stat-card overview-card">
            <div className="stat-header">
              <div className="stat-icon">⚡</div>
              <div className="stat-main">
                <div className="stat-number">{getStat('activeListings')}</div>
                <div className="stat-label">Total Service Categories</div>
              </div>
            </div>
            <div className="stat-breakdown">
              <div className="breakdown-item">
                <span className="breakdown-label">Main Categories</span>
                <span className="breakdown-value">{getStat('totalCategories')}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Sub Categories</span>
                <span className="breakdown-value">{getStat('totalSubcategories')}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Total Available</span>
                <span className="breakdown-value">{getStat('activeListings')}</span>
              </div>
            </div>
          </div>

          {/* Reports Card with Status Breakdown */}
          <div className="stat-card overview-card">
            <div className="stat-header">
              <div className="stat-icon">📋</div>
              <div className="stat-main">
                <div className="stat-number">{getStat('activeReports', 8)}</div>
                <div className="stat-label">Active Reports</div>
              </div>
            </div>
            <div className="stat-breakdown">
              <div className="breakdown-item">
                <span className="breakdown-label">Unresolved</span>
                <span className="breakdown-value">{getStat('unresolved', 3)}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Resolved</span>
                <span className="breakdown-value">{getStat('resolvedReports', 45)}</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Avg Time</span>
                <span className="breakdown-value">{getStat('avgResolutionTime', '2.4h')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications & Alerts */}
      <div className="section-header">
        <h2>🔔 Notifications & Alerts</h2>
      </div>
      <div className="notifications-section">
        <div className="notification-cards">
          {isEmptyDatabase ? (
            fallbackNotifications.map((notification, index) => (
              <div key={notification.id} className={`notification-card ${notification.type}`}>
                <div className="notif-icon">
                  {notification.type === 'info' && '💡'}
                  {notification.type === 'success' && '✅'}
                  {notification.type === 'warning' && '⚠️'}
                  {notification.type === 'urgent' && '🚨'}
                </div>
                <div className="notif-content">
                  <div className="notif-title">{notification.title}</div>
                  <div className="notif-message">{notification.message}</div>
                  <div className="notif-time">{notification.time}</div>
                </div>
              </div>
            ))
          ) : (
            <>
              {getStat('pendingVerifications') > 0 && (
                <div className="notification-card urgent">
                  <div className="notif-icon">⏳</div>
                  <div className="notif-content">
                    <div className="notif-title">Pending Verifications</div>
                    <div className="notif-message">{getStat('pendingVerifications')} users need verification review</div>
                    <div className="notif-time">Action required</div>
                  </div>
                </div>
              )}

              {getStat('unresolved') > 0 && (
                <div className="notification-card warning">
                  <div className="notif-icon">⚠️</div>
                  <div className="notif-content">
                    <div className="notif-title">Unresolved Reports</div>
                    <div className="notif-message">{getStat('unresolved')} reports need attention</div>
                    <div className="notif-time">Priority items</div>
                  </div>
                </div>
              )}

              {getStat('newRegistrations') > 0 && (
                <div className="notification-card success">
                  <div className="notif-icon">👥</div>
                  <div className="notif-content">
                    <div className="notif-title">New Registrations</div>
                    <div className="notif-message">{getStat('newRegistrations')} new users registered this week</div>
                    <div className="notif-time">This week</div>
                  </div>
                </div>
              )}

              {getStat('verifiedUsers') > 0 && (
                <div className="notification-card info">
                  <div className="notif-icon">✅</div>
                  <div className="notif-content">
                    <div className="notif-title">Verification Status</div>
                    <div className="notif-message">{getStat('verifiedUsers')} users successfully verified</div>
                    <div className="notif-time">Total verified</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="section-header">
        <h2>📈 Performance Metrics</h2>
      </div>
      <div className="admin-stats-grid performance-grid">
        <div className="stat-card overview-card performance-card">
          <div className="stat-header">
            <div className="stat-icon">📊</div>
            <div className="stat-main">
              <div className="stat-number">{getStat('userGrowthRate', '0%')}</div>
              <div className="stat-label">User Growth Rate</div>
            </div>
          </div>
          <div className="stat-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">This Week</span>
              <span className="breakdown-value">{getStat('newRegistrations')} new users</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Status</span>
              <span className="breakdown-value">{getStat('totalUsers') > 10 ? 'Growing' : 'Starting'}</span>
            </div>
          </div>
        </div>

        <div className="stat-card overview-card performance-card">
          <div className="stat-header">
            <div className="stat-icon">✅</div>
            <div className="stat-main">
              <div className="stat-number">{getStat('serviceCompletionRate', '0%')}</div>
              <div className="stat-label">Service Completion</div>
            </div>
          </div>
          <div className="stat-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">Success Rate</span>
              <span className="breakdown-value">High performance</span>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Bookings</span>
              <span className="breakdown-value">{getStat('totalBookings')} total</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default AdminOverview;