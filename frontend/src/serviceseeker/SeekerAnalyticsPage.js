import React from 'react';

const SeekerAnalyticsPage = ({ dashboardData }) => {
  return (
    <div className="analytics-content">
      <h1 className="ss-page-title">Trending Services & Market Insights</h1>

      <div className="analytics-grid">
        <div className="chart-section">
          <h3>Monthly Spending</h3>
          <div className="chart-placeholder">
            <div className="chart-bars">
              {dashboardData.analytics?.monthlySpending?.map((data, index) => (
                <div key={index} className="chart-bar">
                  <div className="bar" style={{ height: `${data.amount / 10}px` }}></div>
                  <span>{data.month}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="top-services">
          <h3>Top Service Categories</h3>
          <div className="services-list">
            {dashboardData.analytics?.topCategories?.map((category, index) => (
              <div key={index} className="service-item">
                <div className="service-name">{category.category}</div>
                <div className="service-stats">
                  <span>{category.bookings} bookings</span>
                  <span className="revenue">${category.totalSpent}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="performance-metrics">
        <div className="metric-card">
          <h4>Average Service Cost</h4>
          <div className="metric-value">$125</div>
          <div className="metric-change negative">+8% from last month</div>
        </div>
        <div className="metric-card">
          <h4>Services Used</h4>
          <div className="metric-value">{dashboardData.bookings?.length || 0}</div>
          <div className="metric-change positive">+3 from last month</div>
        </div>
        <div className="metric-card">
          <h4>Satisfaction Rate</h4>
          <div className="metric-value">4.6/5</div>
          <div className="metric-change positive">+0.1 from last month</div>
        </div>
      </div>
    </div>
  );
};

export default SeekerAnalyticsPage;