import React from 'react';

const AnalyticsPage = ({ dashboardData, adminService }) => {
  return (
    <div className="admin-analytics">
      <div className="page-header">
        <h1>Platform Analytics</h1>
        <p>Monitor platform performance and user engagement</p>
      </div>

      {/* Key Performance Indicators */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <h3>User Growth</h3>
            <span className="kpi-period">Last 30 days</span>
          </div>
          <div className="kpi-value">+24.5%</div>
          <div className="kpi-change positive">↗ 342 new users</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header">
            <h3>Booking Success Rate</h3>
            <span className="kpi-period">This month</span>
          </div>
          <div className="kpi-value">87.2%</div>
          <div className="kpi-change positive">↗ +3.1% vs last month</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header">
            <h3>Platform Revenue</h3>
            <span className="kpi-period">Monthly</span>
          </div>
          <div className="kpi-value">{adminService.formatCurrency(dashboardData.stats.totalRevenue)}</div>
          <div className="kpi-change positive">↗ +18.7% growth</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-header">
            <h3>User Retention</h3>
            <span className="kpi-period">30-day</span>
          </div>
          <div className="kpi-value">76.8%</div>
          <div className="kpi-change neutral">→ Stable</div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="analytics-charts">
        <div className="chart-container">
          <div className="chart-header">
            <h3>User Growth Trends</h3>
            <div className="chart-controls">
              <button className="chart-btn active">7D</button>
              <button className="chart-btn">30D</button>
              <button className="chart-btn">90D</button>
              <button className="chart-btn">1Y</button>
            </div>
          </div>
          <div className="chart-placeholder">
            <div className="chart-bars">
              {dashboardData.analytics.userGrowth?.map((data, index) => (
                <div key={index} className="chart-group">
                  <div className="chart-bar providers" style={{ height: `${data.providers * 2}px` }}></div>
                  <div className="chart-bar seekers" style={{ height: `${data.seekers * 2}px` }}></div>
                  <span className="chart-label">{data.month}</span>
                </div>
              ))}
            </div>
            <div className="chart-legend">
              <div className="legend-item">
                <div className="legend-color providers"></div>
                <span>Service Providers</span>
              </div>
              <div className="legend-item">
                <div className="legend-color seekers"></div>
                <span>Service Seekers</span>
              </div>
            </div>
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-header">
            <h3>Booking Statistics by Category</h3>
          </div>
          <div className="category-stats">
            {dashboardData.analytics.bookingStats?.map((category, index) => (
              <div key={index} className="category-item">
                <div className="category-info">
                  <span className="category-name">{category.category}</span>
                  <span className="category-bookings">{category.bookings} bookings</span>
                </div>
                <div className="category-revenue">
                  {adminService.formatCurrency(category.revenue)}
                </div>
                <div className="category-bar">
                  <div
                    className="category-progress"
                    style={{ width: `${(category.bookings / 245) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Engagement Metrics */}
      <div className="engagement-metrics">
        <h3>User Engagement Metrics</h3>
        <div className="metrics-grid">
          <div className="metric-item">
            <div className="metric-icon">📱</div>
            <div className="metric-details">
              <div className="metric-value">5.2</div>
              <div className="metric-label">Avg. Sessions per User</div>
              <div className="metric-change positive">+8.3%</div>
            </div>
          </div>
          <div className="metric-item">
            <div className="metric-icon">⏱️</div>
            <div className="metric-details">
              <div className="metric-value">12:34</div>
              <div className="metric-label">Avg. Session Duration</div>
              <div className="metric-change positive">+15.2%</div>
            </div>
          </div>
          <div className="metric-item">
            <div className="metric-icon">🔄</div>
            <div className="metric-details">
              <div className="metric-value">23.7%</div>
              <div className="metric-label">Bounce Rate</div>
              <div className="metric-change negative">-4.1%</div>
            </div>
          </div>
          <div className="metric-item">
            <div className="metric-icon">📊</div>
            <div className="metric-details">
              <div className="metric-value">8.9</div>
              <div className="metric-label">Pages per Session</div>
              <div className="metric-change positive">+12.5%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Performing Categories */}
      <div className="top-categories">
        <h3>Top Performing Service Categories</h3>
        <div className="categories-table">
          <div className="table-header">
            <span>Category</span>
            <span>Active Listings</span>
            <span>Total Bookings</span>
            <span>Revenue</span>
            <span>Growth</span>
          </div>
          {dashboardData.categories.slice(0, 5).map((category) => (
            <div key={category.id} className="table-row">
              <span className="category-name">{category.name}</span>
              <span className="category-listings">{category.services}</span>
              <span className="category-bookings">324</span>
              <span className="category-revenue">$15,680</span>
              <span className="category-growth positive">+12.3%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Export Options */}
      <div className="analytics-actions">
        <h3>Export & Reports</h3>
        <div className="export-options">
          <button className="export-btn">
            <span className="export-icon">📊</span>
            <span>Export Analytics Report</span>
          </button>
          <button className="export-btn">
            <span className="export-icon">📈</span>
            <span>Generate Performance Report</span>
          </button>
          <button className="export-btn">
            <span className="export-icon">📋</span>
            <span>Download User Data</span>
          </button>
          <button className="export-btn">
            <span className="export-icon">💰</span>
            <span>Revenue Summary</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;