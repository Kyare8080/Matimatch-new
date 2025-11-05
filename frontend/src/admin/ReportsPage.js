import React, { useState } from 'react';

const ReportsPage = ({ adminService }) => {
  const [reportType, setReportType] = useState('user_activity');
  const [dateRange, setDateRange] = useState('last_30_days');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      const reportConfig = {
        type: reportType,
        dateRange: dateRange,
        format: 'pdf'
      };
      await adminService.generateReport(reportConfig);
      console.log('Report generated successfully');
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const reportTypes = [
    { value: 'user_activity', label: 'User Activity Report', description: 'User registration, login patterns, and engagement metrics' },
    { value: 'booking_analytics', label: 'Booking Analytics', description: 'Booking trends, success rates, and category performance' },
    { value: 'financial_summary', label: 'Financial Summary', description: 'Revenue, commission, and payment statistics' },
    { value: 'platform_health', label: 'Platform Health Report', description: 'System performance, uptime, and technical metrics' },
    { value: 'verification_status', label: 'Verification Status Report', description: 'User verification progress and statistics' },
    { value: 'category_performance', label: 'Category Performance', description: 'Service category analysis and trends' }
  ];

  const dateRanges = [
    { value: 'last_7_days', label: 'Last 7 Days' },
    { value: 'last_30_days', label: 'Last 30 Days' },
    { value: 'last_90_days', label: 'Last 90 Days' },
    { value: 'last_6_months', label: 'Last 6 Months' },
    { value: 'last_year', label: 'Last Year' },
    { value: 'custom', label: 'Custom Range' }
  ];

  return (
    <div className="reports-page">
      <div className="page-header">
        <h1>Reports & Analytics</h1>
        <p>Generate comprehensive reports and data exports</p>
      </div>

      {/* Report Generator */}
      <div className="report-generator">
        <h3>Generate New Report</h3>
        <div className="report-form">
          <div className="form-group">
            <label>Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="form-select"
            >
              {reportTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <small className="form-hint">
              {reportTypes.find(t => t.value === reportType)?.description}
            </small>
          </div>

          <div className="form-group">
            <label>Date Range</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="form-select"
            >
              {dateRanges.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-actions">
            <button
              className="btn-primary"
              onClick={handleGenerateReport}
              disabled={isGenerating}
            >
              {isGenerating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Reports */}
      <div className="quick-reports">
        <h3>Quick Reports</h3>
        <div className="quick-reports-grid">
          <div className="quick-report-card">
            <div className="report-icon">👥</div>
            <div className="report-info">
              <h4>Daily User Summary</h4>
              <p>New registrations, active users, and engagement</p>
            </div>
            <button className="btn-outline">Generate</button>
          </div>
          <div className="quick-report-card">
            <div className="report-icon">📊</div>
            <div className="report-info">
              <h4>Weekly Platform Stats</h4>
              <p>Bookings, revenue, and key performance indicators</p>
            </div>
            <button className="btn-outline">Generate</button>
          </div>
          <div className="quick-report-card">
            <div className="report-icon">💰</div>
            <div className="report-info">
              <h4>Monthly Financial Report</h4>
              <p>Revenue breakdown, commissions, and trends</p>
            </div>
            <button className="btn-outline">Generate</button>
          </div>
          <div className="quick-report-card">
            <div className="report-icon">🔍</div>
            <div className="report-info">
              <h4>Service Category Analysis</h4>
              <p>Category performance and market insights</p>
            </div>
            <button className="btn-outline">Generate</button>
          </div>
        </div>
      </div>

      {/* Recent Reports */}
      <div className="recent-reports">
        <h3>Recent Reports</h3>
        <div className="reports-table">
          <div className="table-header">
            <span>Report Name</span>
            <span>Type</span>
            <span>Generated</span>
            <span>Size</span>
            <span>Actions</span>
          </div>
          <div className="table-row">
            <span className="report-name">User Activity Report - January 2024</span>
            <span className="report-type">User Activity</span>
            <span className="report-date">2 hours ago</span>
            <span className="report-size">2.3 MB</span>
            <div className="report-actions">
              <button className="btn-sm">Download</button>
              <button className="btn-sm-outline">View</button>
              <button className="btn-sm-outline">Share</button>
            </div>
          </div>
          <div className="table-row">
            <span className="report-name">Financial Summary - Q1 2024</span>
            <span className="report-type">Financial</span>
            <span className="report-date">1 day ago</span>
            <span className="report-size">1.8 MB</span>
            <div className="report-actions">
              <button className="btn-sm">Download</button>
              <button className="btn-sm-outline">View</button>
              <button className="btn-sm-outline">Share</button>
            </div>
          </div>
          <div className="table-row">
            <span className="report-name">Platform Health Report - Weekly</span>
            <span className="report-type">Platform Health</span>
            <span className="report-date">3 days ago</span>
            <span className="report-size">1.1 MB</span>
            <div className="report-actions">
              <button className="btn-sm">Download</button>
              <button className="btn-sm-outline">View</button>
              <button className="btn-sm-outline">Share</button>
            </div>
          </div>
        </div>
      </div>

      {/* Scheduled Reports */}
      <div className="scheduled-reports">
        <div className="section-header">
          <h3>Scheduled Reports</h3>
          <button className="btn-primary">Add Schedule</button>
        </div>
        <div className="scheduled-list">
          <div className="scheduled-item">
            <div className="schedule-info">
              <h4>Weekly User Activity Report</h4>
              <p>Automated every Monday at 9:00 AM</p>
            </div>
            <div className="schedule-status active">Active</div>
            <div className="schedule-actions">
              <button className="btn-sm-outline">Edit</button>
              <button className="btn-sm-outline">Pause</button>
            </div>
          </div>
          <div className="scheduled-item">
            <div className="schedule-info">
              <h4>Monthly Financial Summary</h4>
              <p>Automated on 1st of every month at 10:00 AM</p>
            </div>
            <div className="schedule-status active">Active</div>
            <div className="schedule-actions">
              <button className="btn-sm-outline">Edit</button>
              <button className="btn-sm-outline">Pause</button>
            </div>
          </div>
        </div>
      </div>

      {/* Export Options */}
      <div className="export-options">
        <h3>Data Export</h3>
        <div className="export-grid">
          <div className="export-item">
            <div className="export-icon">📊</div>
            <div className="export-info">
              <h4>User Data Export</h4>
              <p>Export user information in CSV or Excel format</p>
            </div>
            <button className="btn-outline">Export</button>
          </div>
          <div className="export-item">
            <div className="export-icon">🧾</div>
            <div className="export-info">
              <h4>Booking Data Export</h4>
              <p>Export booking and transaction data</p>
            </div>
            <button className="btn-outline">Export</button>
          </div>
          <div className="export-item">
            <div className="export-icon">📈</div>
            <div className="export-info">
              <h4>Analytics Data Export</h4>
              <p>Export platform analytics and metrics</p>
            </div>
            <button className="btn-outline">Export</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;