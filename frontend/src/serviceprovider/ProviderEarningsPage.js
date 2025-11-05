import React from 'react';

const EarningsPage = ({ dashboardData }) => {
  return (
    <div className="earnings-content">
      <h1 className="sp-page-title">Earnings & Payments</h1>

      <div className="earnings-summary">
        <div className="earning-stat">
          <span className="stat-number">${dashboardData.revenue}</span>
          <span className="stat-label">Total Earnings</span>
        </div>
        <div className="earning-stat">
          <span className="stat-number">$850</span>
          <span className="stat-label">Pending</span>
        </div>
        <div className="earning-stat">
          <span className="stat-number">$1,240</span>
          <span className="stat-label">This Month</span>
        </div>
      </div>

      <div className="earnings-list">
        <h3>Recent Transactions</h3>
        {dashboardData.earnings.map((earning) => (
          <div key={earning.id} className="earning-card">
            <div className="earning-details">
              <h4>{earning.client}</h4>
              <p>{earning.service}</p>
              <span className="earning-date">{earning.date}</span>
            </div>
            <div className="earning-amount">
              <span className="amount">${earning.amount}</span>
              <span className={`status-badge ${earning.status.toLowerCase()}`}>
                {earning.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EarningsPage;