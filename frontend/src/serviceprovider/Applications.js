import React, { useState, useEffect } from 'react';
import './Applications.css';

const Applications = () => {
  const [activeTab, setActiveTab] = useState('received');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [statusFilter, setStatusFilter] = useState('all');

  // Dummy data for received applications (seekers applying to provider's job posts)
  const [receivedApplications] = useState([
    {
      id: 1,
      applicantName: 'Sarah Johnson',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Website Design & Development',
      appliedDate: '2024-01-15T10:30:00',
      proposedBudget: { min: 800, max: 1200 },
      status: 'pending',
      message: 'I have 5+ years of experience in React and Node.js development. I can deliver this project within 2 weeks.',
      portfolio: ['Portfolio link 1', 'Portfolio link 2'],
      rating: 4.8,
      completedJobs: 47
    },
    {
      id: 2,
      applicantName: 'Michael Chen',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Logo Design for Bakery',
      appliedDate: '2024-01-14T15:45:00',
      proposedBudget: { min: 150, max: 250 },
      status: 'accepted',
      message: 'I specialize in food industry branding. Check out my portfolio for similar bakery projects.',
      portfolio: ['Behance profile', 'Dribbble profile'],
      rating: 4.9,
      completedJobs: 89
    },
    {
      id: 3,
      applicantName: 'Emily Davis',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Social Media Management',
      appliedDate: '2024-01-13T09:15:00',
      proposedBudget: { min: 300, max: 500 },
      status: 'declined',
      message: 'I can help you grow your social media presence with proven strategies and content creation.',
      portfolio: ['Instagram case study', 'LinkedIn growth results'],
      rating: 4.6,
      completedJobs: 32
    },
    {
      id: 4,
      applicantName: 'David Wilson',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Mobile App Development',
      appliedDate: '2024-01-12T14:20:00',
      proposedBudget: { min: 2000, max: 3500 },
      status: 'new',
      message: 'I have extensive experience in React Native and Flutter development. Let\'s discuss your app requirements.',
      portfolio: ['App Store apps', 'GitHub repositories'],
      rating: 4.7,
      completedJobs: 23
    }
  ]);

  // Dummy data for sent applications (provider applying to seeker's job posts)
  const [sentApplications] = useState([
    {
      id: 1,
      jobTitle: 'E-commerce Website Development',
      clientName: 'TechStart Inc.',
      appliedDate: '2024-01-16T11:00:00',
      proposedBudget: { amount: 1800 },
      status: 'pending',
      jobBudget: { min: 1500, max: 2500 },
      message: 'I propose to build your e-commerce site using React and Node.js with full payment integration.',
      deadline: '2024-02-15',
      competition: 8 // number of other applicants
    },
    {
      id: 2,
      jobTitle: 'Brand Identity Design',
      clientName: 'Green Earth Cafe',
      appliedDate: '2024-01-15T16:30:00',
      proposedBudget: { amount: 450 },
      status: 'accepted',
      jobBudget: { min: 300, max: 600 },
      message: 'I can create a complete brand identity that reflects your eco-friendly values.',
      deadline: '2024-01-25',
      competition: 12
    },
    {
      id: 3,
      jobTitle: 'SEO Optimization Services',
      clientName: 'Local Fitness Gym',
      appliedDate: '2024-01-14T08:45:00',
      proposedBudget: { amount: 350 },
      status: 'declined',
      jobBudget: { min: 200, max: 400 },
      message: 'I can improve your website ranking with proven SEO strategies and monthly reporting.',
      deadline: '2024-02-01',
      competition: 15
    },
    {
      id: 4,
      jobTitle: 'Photography for Product Catalog',
      clientName: 'Fashion Boutique',
      appliedDate: '2024-01-13T13:10:00',
      proposedBudget: { amount: 600 },
      status: 'withdrawn',
      jobBudget: { min: 400, max: 800 },
      message: 'I specialize in fashion photography and can provide high-quality product images.',
      deadline: '2024-01-30',
      competition: 6
    }
  ]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return '🟡';
      case 'accepted': return '🟢';
      case 'declined': return '🔴';
      case 'new': return '⚪';
      case 'withdrawn': return '⚫';
      default: return '⚪';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'declined': return 'Declined';
      case 'new': return 'New';
      case 'withdrawn': return 'Withdrawn';
      default: return 'Unknown';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));

    if (diffHours < 24) {
      return `${diffHours} hours ago`;
    } else {
      return `${diffDays} days ago`;
    }
  };

  const formatBudget = (budget) => {
    if (budget.min && budget.max) {
      return `$${budget.min} - $${budget.max}`;
    } else if (budget.amount) {
      return `$${budget.amount}`;
    }
    return 'Not specified';
  };

  const filteredApplications = () => {
    const applications = activeTab === 'received' ? receivedApplications : sentApplications;

    return applications
      .filter(app => {
        const matchesSearch = activeTab === 'received'
          ? app.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.jobTitle.toLowerCase().includes(searchTerm.toLowerCase())
          : app.jobTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.clientName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || app.status === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.appliedDate) - new Date(a.appliedDate);
        }
        return 0;
      });
  };

  const getTabCount = (tabType) => {
    const applications = tabType === 'received' ? receivedApplications : sentApplications;
    return applications.length;
  };

  return (
    <div className="applications-container">
      {/* Header Section */}
      <div className="applications-header">
        <div className="header-content">
          <h2>Applications</h2>
          <p>Manage your job applications and requests</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search applications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              {searchTerm && (
                <button
                  className="clear-search-btn"
                  onClick={() => setSearchTerm('')}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <button
            className="search-input-button"
            onClick={() => {
              const searchInput = document.querySelector('.search-input');
              if (searchInput) {
                searchInput.focus();
              }
            }}
            type="button"
          >
            Search
          </button>

          <div className="filter-controls">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-dropdown"
            >
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="filter-dropdown"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="declined">Declined</option>
              {activeTab === 'received' && <option value="new">New</option>}
              {activeTab === 'sent' && <option value="withdrawn">Withdrawn</option>}
            </select>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="applications-tabs">
        <button
          className={`tab-button ${activeTab === 'received' ? 'active' : ''}`}
          onClick={() => setActiveTab('received')}
        >
          📥 Received ({getTabCount('received')})
        </button>
        <button
          className={`tab-button ${activeTab === 'sent' ? 'active' : ''}`}
          onClick={() => setActiveTab('sent')}
        >
          📤 Sent ({getTabCount('sent')})
        </button>
      </div>

      {/* Applications Content */}
      <div className="applications-content">
        {filteredApplications().length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No Applications Yet</h3>
            <p>
              {activeTab === 'received'
                ? 'Applications will appear here when seekers apply to your job posts.'
                : 'Your submitted applications will appear here when you apply to seeker job posts.'}
            </p>
          </div>
        ) : activeTab === 'received' ? (
          // TABLE FORMAT for Received Applications (Seekers applying to provider jobs)
          <div className="applications-table-container">
            <div className="table-header">
              <h3>📥 Received Applications ({filteredApplications().length})</h3>
              <div className="bulk-actions">
                <button className="bulk-action-btn">Accept Selected</button>
                <button className="bulk-action-btn decline">Decline Selected</button>
              </div>
            </div>

            <div className="applications-table">
              <table>
                <thead>
                  <tr>
                    <th><input type="checkbox" /></th>
                    <th>Applicant</th>
                    <th>Job Post</th>
                    <th>Applied Date</th>
                    <th>Proposed Budget</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications().map((application) => (
                    <tr key={application.id} className={`table-row ${application.status}`}>
                      <td>
                        <input type="checkbox" className="row-checkbox" />
                      </td>
                      <td>
                        <div className="applicant-cell">
                          <img
                            src={application.applicantAvatar}
                            alt={application.applicantName}
                            className="applicant-photo"
                          />
                          <div className="applicant-info">
                            <div className="applicant-name">{application.applicantName}</div>
                            <div className="applicant-stats">{application.completedJobs} jobs completed</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="job-cell">
                          <div className="job-title">{application.jobTitle}</div>
                          <div className="job-snippet">{application.message.substring(0, 50)}...</div>
                        </div>
                      </td>
                      <td>
                        <div className="date-cell">{formatDate(application.appliedDate)}</div>
                      </td>
                      <td>
                        <div className="budget-cell">{formatBudget(application.proposedBudget)}</div>
                      </td>
                      <td>
                        <div className="rating-cell">
                          <span className="rating-stars">⭐ {application.rating}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${application.status}`}>
                          {getStatusIcon(application.status)} {getStatusText(application.status)}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="table-btn view">View</button>
                          {application.status === 'pending' || application.status === 'new' ? (
                            <>
                              <button className="table-btn accept">Accept</button>
                              <button className="table-btn decline">Decline</button>
                            </>
                          ) : (
                            <button className="table-btn secondary">Details</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          // CARD FORMAT for Sent Applications (Provider applying to seeker services)
          <div className="applications-cards-container">
            <div className="cards-header">
              <h3>📤 Sent Applications ({filteredApplications().length})</h3>
            </div>

            <div className="applications-grid">
              {filteredApplications().map((application) => (
                <div key={application.id} className="application-card sent-card">
                  <div className="card-type-indicator">
                    📤 SENT APPLICATION
                  </div>

                  <div className="application-content">
                    <h4>Applied to: "{application.jobTitle}"</h4>
                    <div className="client-info">
                      <span>👤 Client: {application.clientName}</span>
                    </div>
                    <div className="application-meta">
                      <span className="time">⏰ {formatDate(application.appliedDate)}</span>
                      <span className="budget">💰 Proposed: {formatBudget(application.proposedBudget)}</span>
                      <span className={`status ${application.status}`}>
                        {getStatusIcon(application.status)} {getStatusText(application.status)}
                      </span>
                    </div>
                    <div className="job-details-meta">
                      <span>📊 Job Budget: {formatBudget(application.jobBudget)}</span>
                      <span>👥 {application.competition} applicants</span>
                    </div>
                    <p className="application-message">{application.message}</p>
                  </div>

                  <div className="application-actions">
                    <button className="action-btn view-btn">View Details</button>
                    {application.status === 'pending' ? (
                      <>
                        <button className="action-btn secondary-btn">Edit Proposal</button>
                        <button className="action-btn decline-btn">Withdraw</button>
                      </>
                    ) : application.status === 'accepted' ? (
                      <button className="action-btn accept-btn">Start Project</button>
                    ) : (
                      <button className="action-btn secondary-btn">View Result</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Applications;