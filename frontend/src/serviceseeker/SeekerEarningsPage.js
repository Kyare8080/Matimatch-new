import React from 'react';

const SeekerEarningsPage = ({ dashboardData }) => {
  return (
    <div className="earnings-content">
      <h1 className="ss-page-title">Spending & Budget Tracking</h1>

      <div className="earnings-summary">
        <div className="earning-stat">
          <span className="stat-number">${dashboardData.totalSpending || 0}</span>
          <span className="stat-label">Total Spending</span>
        </div>
        <div className="earning-stat">
          <span className="stat-number">${dashboardData.monthlySpending || 0}</span>
          <span className="stat-label">This Month</span>
        </div>
        <div className="earning-stat">
          <span className="stat-number">${dashboardData.budgetRemaining || 0}</span>
          <span className="stat-label">Budget Remaining</span>
        </div>
      </div>

      <div className="earnings-list">
        <h3>Recent Payments</h3>
        {dashboardData.earnings?.map((payment) => (
          <div key={payment.id} className="earning-card">
            <div className="earning-details">
              <h4>{payment.provider}</h4>
              <p>{payment.service}</p>
              <span className="earning-date">{payment.date}</span>
            </div>
            <div className="earning-amount">
              <span className="amount">-${payment.amount}</span>
              <span className={`status-badge ${payment.status?.toLowerCase()}`}>
                {payment.status}
              </span>
            </div>
          </div>
        ))}
        {(!dashboardData.earnings || dashboardData.earnings.length === 0) && (
          <div className="empty-state">
            <p>No payment history available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SeekerEarningsPage;