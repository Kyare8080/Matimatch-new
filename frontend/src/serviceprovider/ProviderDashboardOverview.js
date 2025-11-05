import React from 'react';

const ProviderDashboardOverview = ({
  user,
  dashboardData,
  setActivePage
}) => {
  return (
    <div className="dashboard-content">
      <h1 className="sp-page-title">Dashboard Overview</h1>

      {/* Verification Banner */}
      {user?.verification_status !== 'verified' && (
        <div className="verification-banner critical">
          <div className="verification-banner-content">
            <div className="verification-banner-icon">🚫</div>
            <div className="verification-banner-text">
              <h3>Verification Required</h3>
              <p>Complete identity verification to list services and accept bookings.</p>
            </div>
            <button className="btn-primary verification-banner-btn">
              Complete Verification
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <div className="sp-hero">
        <div className="sp-hero-left">
          <h2>Welcome back, {user?.full_name}!</h2>
          <p>Manage your services, track bookings and grow your business.</p>
          <div className="sp-hero-actions">
            <button
              className={`btn-primary ${user?.verification_status !== 'verified' ? 'disabled' : ''}`}
              onClick={() => user?.verification_status === 'verified' ? setActivePage("listings") : null}
              disabled={user?.verification_status !== 'verified'}
            >
              {user?.verification_status === 'verified' ? 'Add New Service' : 'Verify to Add Services'}
            </button>
            <button className="btn-outline" onClick={() => setActivePage("appointments")}>
              View Appointments
            </button>
          </div>
        </div>
        <div className="sp-hero-stats">
          <div className="stat">
            <div className="stat-value">{dashboardData.totalBookings}</div>
            <div className="stat-label">Total Bookings</div>
          </div>
          <div className="stat">
            <div className="stat-value">{dashboardData.rating}</div>
            <div className="stat-label">Average Rating</div>
          </div>
          <div className="stat">
            <div className="stat-value">${dashboardData.revenue}</div>
            <div className="stat-label">Total Revenue</div>
          </div>
          <div className="stat">
            <div className="stat-value">{dashboardData.activeListings}</div>
            <div className="stat-label">Active Services</div>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="quick-stats">
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <div className="stat-number">5</div>
            <div className="stat-label">Upcoming Appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💬</div>
          <div className="stat-info">
            <div className="stat-number">3</div>
            <div className="stat-label">Unread Messages</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <div className="stat-number">2</div>
            <div className="stat-label">New Reviews</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-number">$850</div>
            <div className="stat-label">Pending Payments</div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="activity-section">
        <h3>Recent Activity</h3>
        <div className="activity-list">
          <div className="activity-item">
            <div className="activity-icon">📅</div>
            <div className="activity-details">
              <div className="activity-title">New booking from John Smith</div>
              <div className="activity-time">2 hours ago</div>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">⭐</div>
            <div className="activity-details">
              <div className="activity-title">New 5-star review received</div>
              <div className="activity-time">5 hours ago</div>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">💰</div>
            <div className="activity-details">
              <div className="activity-title">Payment received - $150</div>
              <div className="activity-time">1 day ago</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboardOverview;