import React from 'react';

/**
 * Dashboard Overview Component
 * Displays the main dashboard with statistics and recent activities
 */
const DashboardOverview = ({
  user,
  dashboardData,
  dashboardService,
  setActivePage
}) => {
  return (
    <div className="dashboard-content">
      <h1 className="ss-page-title">Dashboard Overview</h1>

      {/* Hero Section */}
      <div className="ss-hero">
        <div className="ss-hero-left">
          <h2>Welcome back, {user?.full_name}!</h2>
          <p>Find the perfect service providers for all your needs.</p>
          <div className="ss-hero-actions">
            <button className="btn-primary" onClick={() => setActivePage("browse")}>
              Browse Services
            </button>
            <button className="btn-outline" onClick={() => setActivePage("requests")}>
              Post Request
            </button>
          </div>
        </div>
        <div className="ss-hero-image" aria-hidden />
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="stat-card">
          <div className="stat-icon">🧾</div>
          <div className="stat-info">
            <div className="stat-number">{dashboardData.bookings.length}</div>
            <div className="stat-label">Total Bookings</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">❤️</div>
          <div className="stat-info">
            <div className="stat-number">{dashboardData.favorites.length}</div>
            <div className="stat-label">Favorite Services</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <div className="stat-number">{dashboardData.reviews.length}</div>
            <div className="stat-label">Reviews Given</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">➕</div>
          <div className="stat-info">
            <div className="stat-number">{dashboardData.requests.length}</div>
            <div className="stat-label">Active Requests</div>
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="activity-section">
        <h3>Recent Bookings</h3>
        <div className="activity-list">
          {dashboardData.bookings.slice(0, 3).map((booking) => (
            <div key={booking.id} className="activity-item">
              <div className="activity-icon">🧾</div>
              <div className="activity-details">
                <div className="activity-title">
                  {booking.service_title} with {booking.provider_name}
                </div>
                <div className="activity-time">{booking.date} at {booking.time}</div>
              </div>
              <div className={`activity-status ${booking.status.toLowerCase()}`}>
                {booking.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Services */}
      <div className="recommendations">
        <h3>Recommended for You</h3>
        <div className="ss-grid">
          {dashboardData.services.slice(0, 3).map((service) => (
            <article key={service.id} className="ss-card">
              <div className="ss-card-media" />
              <div className="ss-card-body">
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <p className="service-provider">By: {service.provider_name}</p>
                <p className="service-price">${service.price}</p>
                <div className="ss-card-actions">
                  <button className="btn-sm">View</button>
                  <button className="btn-sm-outline">Contact</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;