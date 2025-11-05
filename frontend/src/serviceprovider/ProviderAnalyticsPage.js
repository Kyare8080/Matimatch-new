import React from 'react';

const AnalyticsPage = ({ dashboardData }) => {
  return (
    <div className="analytics-content">
      <h1 className="sp-page-title">Analytics & Performance</h1>

      <div className="analytics-grid">
        <div className="chart-section">
          <h3>Monthly Performance</h3>
          <div className="chart-placeholder">
            <div className="chart-bars">
              {dashboardData.analytics.monthlyBookings?.map((data, index) => (
                <div key={index} className="chart-bar">
                  <div className="bar" style={{ height: `${data.bookings * 3}px` }}></div>
                  <span>{data.month}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="top-services">
          <h3>Top Services</h3>
          <div className="services-list">
            {dashboardData.analytics.topServices?.map((service, index) => (
              <div key={index} className="service-item">
                <div className="service-name">{service.service}</div>
                <div className="service-stats">
                  <span>{service.bookings} bookings</span>
                  <span className="revenue">${service.revenue}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="performance-metrics">
        <div className="metric-card">
          <h4>Response Time</h4>
          <div className="metric-value">2.3 hours</div>
          <div className="metric-change positive">-15% from last month</div>
        </div>
        <div className="metric-card">
          <h4>Completion Rate</h4>
          <div className="metric-value">96.2%</div>
          <div className="metric-change positive">+2.1% from last month</div>
        </div>
        <div className="metric-card">
          <h4>Customer Satisfaction</h4>
          <div className="metric-value">4.8/5</div>
          <div className="metric-change positive">+0.2 from last month</div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;