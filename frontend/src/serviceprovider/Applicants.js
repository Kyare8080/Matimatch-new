import React, { useState, useEffect } from 'react';
import './Applicants.css';

const Applicants = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedApplicants, setSelectedApplicants] = useState([]);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'flashcards'

  // Dummy data for received applications (seekers applying to provider's job posts)
  const [applicants] = useState([
    {
      id: 1,
      applicantName: 'Sarah Johnson',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Website Design & Development',
      appliedDate: '2024-01-15T10:30:00',
      proposedBudget: { min: 800, max: 1200 },
      status: 'pending',
      message: 'I have 5+ years of experience in React and Node.js development. I can deliver this project within 2 weeks with modern responsive design.',
      portfolio: ['Portfolio link 1', 'Portfolio link 2'],
      rating: 4.8,
      completedJobs: 47,
      phone: '+1-555-0123',
      email: 'sarah.johnson@email.com',
      location: 'New York, NY'
    },
    {
      id: 2,
      applicantName: 'Michael Chen',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Logo Design for Bakery',
      appliedDate: '2024-01-14T15:45:00',
      proposedBudget: { min: 150, max: 250 },
      status: 'accepted',
      message: 'I specialize in food industry branding. Check out my portfolio for similar bakery projects. I can provide 3 initial concepts.',
      portfolio: ['Behance profile', 'Dribbble profile'],
      rating: 4.9,
      completedJobs: 89,
      phone: '+1-555-0456',
      email: 'michael.chen@email.com',
      location: 'San Francisco, CA'
    },
    {
      id: 3,
      applicantName: 'Emily Davis',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Social Media Management',
      appliedDate: '2024-01-13T09:15:00',
      proposedBudget: { min: 300, max: 500 },
      status: 'declined',
      message: 'I can help you grow your social media presence with proven strategies and content creation. Monthly analytics included.',
      portfolio: ['Instagram case study', 'LinkedIn growth results'],
      rating: 4.6,
      completedJobs: 32,
      phone: '+1-555-0789',
      email: 'emily.davis@email.com',
      location: 'Austin, TX'
    },
    {
      id: 4,
      applicantName: 'David Wilson',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Mobile App Development',
      appliedDate: '2024-01-12T14:20:00',
      proposedBudget: { min: 2000, max: 3500 },
      status: 'new',
      message: 'I have extensive experience in React Native and Flutter development. Let me discuss your app requirements in detail.',
      portfolio: ['App Store apps', 'GitHub repositories'],
      rating: 4.7,
      completedJobs: 23,
      phone: '+1-555-0321',
      email: 'david.wilson@email.com',
      location: 'Seattle, WA'
    },
    {
      id: 5,
      applicantName: 'Lisa Rodriguez',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Content Writing Services',
      appliedDate: '2024-01-11T11:30:00',
      proposedBudget: { min: 200, max: 400 },
      status: 'pending',
      message: 'Professional content writer with SEO expertise. I can create engaging blog posts and web copy that converts visitors.',
      portfolio: ['Writing samples', 'Client testimonials'],
      rating: 4.5,
      completedJobs: 67,
      phone: '+1-555-0654',
      email: 'lisa.rodriguez@email.com',
      location: 'Miami, FL'
    },
    {
      id: 6,
      applicantName: 'James Thompson',
      applicantAvatar: '/api/placeholder/40/40',
      jobTitle: 'Video Editing Project',
      appliedDate: '2024-01-10T16:45:00',
      proposedBudget: { min: 600, max: 900 },
      status: 'new',
      message: 'Video editor with 8+ years experience. I work with Adobe Premiere Pro and After Effects for professional results.',
      portfolio: ['YouTube channel', 'Commercial work reel'],
      rating: 4.8,
      completedJobs: 41,
      phone: '+1-555-0987',
      email: 'james.thompson@email.com',
      location: 'Los Angeles, CA'
    }
  ]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));

    if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else {
      return `${diffDays}d ago`;
    }
  };

  const formatBudget = (budget) => {
    if (budget.min && budget.max) {
      return `$${budget.min} - $${budget.max}`;
    }
    return 'Not specified';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return '🟡';
      case 'accepted': return '🟢';
      case 'declined': return '🔴';
      case 'new': return '🆕';
      default: return '⚪';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'declined': return 'Declined';
      case 'new': return 'New';
      default: return 'Unknown';
    }
  };

  const filteredApplicants = () => {
    return applicants
      .filter(applicant => {
        const matchesSearch =
          applicant.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          applicant.jobTitle.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || applicant.status === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.appliedDate) - new Date(a.appliedDate);
        }
        return 0;
      });
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedApplicants(filteredApplicants().map(app => app.id));
    } else {
      setSelectedApplicants([]);
    }
  };

  const handleSelectApplicant = (applicantId, checked) => {
    if (checked) {
      setSelectedApplicants(prev => [...prev, applicantId]);
    } else {
      setSelectedApplicants(prev => prev.filter(id => id !== applicantId));
    }
  };

  const handleBulkAction = (action) => {
    console.log(`${action} selected applicants:`, selectedApplicants);
    // Handle bulk actions here
    setSelectedApplicants([]);
  };

  return (
    <div className="applicants-container">
      {/* Header Section - Following JobPostings pattern */}
      <div className="applicants-header">
        <div className="header-content">
          <h2>Applicants</h2>
          <p>Manage seekers who applied to your job posts</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search applicants..."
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
              <option value="new">New</option>
            </select>
          </div>

          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              📊
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'flashcards' ? 'active' : ''}`}
              onClick={() => setViewMode('flashcards')}
              title="Flashcards View"
            >
              🗃️
            </button>
          </div>
        </div>
      </div>

      {/* Content - Table or Flashcards */}
      {viewMode === 'table' ? (
        <div className="applicants-table-container">
          {selectedApplicants.length > 0 && (
            <div className="bulk-actions-bar">
              <span className="selected-count">{selectedApplicants.length} applicant(s) selected</span>
              <div className="bulk-action-buttons">
                <button
                  className="bulk-btn accept"
                  onClick={() => handleBulkAction('accept')}
                >
                  Accept Selected
                </button>
                <button
                  className="bulk-btn decline"
                  onClick={() => handleBulkAction('decline')}
                >
                  Decline Selected
                </button>
                <button
                  className="bulk-btn cancel"
                  onClick={() => setSelectedApplicants([])}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="applicants-table">
            <table>
              <thead>
                <tr>
                  <th className="checkbox-col">
                    <input
                      type="checkbox"
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      checked={selectedApplicants.length === filteredApplicants().length && filteredApplicants().length > 0}
                    />
                  </th>
                  <th>Applicant</th>
                  <th>Job Post</th>
                  <th>Applied</th>
                  <th>Proposed Budget</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplicants().length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty-row">
                      <div className="empty-state">
                        <div className="empty-icon">📋</div>
                        <h3>No Applicants Found</h3>
                        <p>No applicants match your current search and filter criteria.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredApplicants().map((applicant) => (
                    <tr key={applicant.id} className={`table-row ${applicant.status}`}>
                      <td className="checkbox-col">
                        <input
                          type="checkbox"
                          checked={selectedApplicants.includes(applicant.id)}
                          onChange={(e) => handleSelectApplicant(applicant.id, e.target.checked)}
                        />
                      </td>
                      <td>
                        <div className="applicant-cell">
                          <img
                            src={applicant.applicantAvatar}
                            alt={applicant.applicantName}
                            className="applicant-photo"
                          />
                          <div className="applicant-info">
                            <div className="applicant-name">{applicant.applicantName}</div>
                            <div className="applicant-stats">{applicant.completedJobs} jobs • {applicant.location}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="job-cell">
                          <div className="job-title">{applicant.jobTitle}</div>
                          <div className="job-snippet">{applicant.message.substring(0, 60)}...</div>
                        </div>
                      </td>
                      <td>
                        <div className="date-cell">{formatDate(applicant.appliedDate)}</div>
                      </td>
                      <td>
                        <div className="budget-cell">{formatBudget(applicant.proposedBudget)}</div>
                      </td>
                      <td>
                        <div className="rating-cell">
                          <span className="rating-stars">⭐ {applicant.rating}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${applicant.status}`}>
                          {getStatusIcon(applicant.status)} {getStatusText(applicant.status)}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="table-btn view">View</button>
                          {applicant.status === 'pending' || applicant.status === 'new' ? (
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="applicants-flashcards-container">
          {selectedApplicants.length > 0 && (
            <div className="bulk-actions-bar">
              <span className="selected-count">{selectedApplicants.length} applicant(s) selected</span>
              <div className="bulk-action-buttons">
                <button
                  className="bulk-btn accept"
                  onClick={() => handleBulkAction('accept')}
                >
                  Accept Selected
                </button>
                <button
                  className="bulk-btn decline"
                  onClick={() => handleBulkAction('decline')}
                >
                  Decline Selected
                </button>
                <button
                  className="bulk-btn cancel"
                  onClick={() => setSelectedApplicants([])}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {filteredApplicants().length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🗃️</div>
              <h3>No Applicants Found</h3>
              <p>No applicants match your current search and filter criteria.</p>
            </div>
          ) : (
            <div className="applicants-flashcards-grid">
              {filteredApplicants().map((applicant) => (
                <div key={applicant.id} className={`applicant-flashcard ${applicant.status}`}>
                  <div className="flashcard-header">
                    <div className="flashcard-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedApplicants.includes(applicant.id)}
                        onChange={(e) => handleSelectApplicant(applicant.id, e.target.checked)}
                      />
                    </div>
                    <div className={`flashcard-status ${applicant.status}`}>
                      {getStatusIcon(applicant.status)} {getStatusText(applicant.status)}
                    </div>
                    <div className="flashcard-date">{formatDate(applicant.appliedDate)}</div>
                  </div>

                  <div className="flashcard-applicant">
                    <img
                      src={applicant.applicantAvatar}
                      alt={applicant.applicantName}
                      className="flashcard-avatar"
                    />
                    <div className="flashcard-applicant-info">
                      <h3 className="flashcard-name">{applicant.applicantName}</h3>
                      <div className="flashcard-stats">
                        <span>⭐ {applicant.rating}</span>
                        <span>•</span>
                        <span>{applicant.completedJobs} jobs</span>
                        <span>•</span>
                        <span>📍 {applicant.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flashcard-job">
                    <h4 className="flashcard-job-title">{applicant.jobTitle}</h4>
                    <p className="flashcard-message">{applicant.message}</p>
                  </div>

                  <div className="flashcard-budget">
                    <div className="budget-label">Proposed Budget</div>
                    <div className="budget-amount">{formatBudget(applicant.proposedBudget)}</div>
                  </div>

                  <div className="flashcard-contact">
                    <div className="contact-info">
                      <span>📧 {applicant.email}</span>
                      <span>📞 {applicant.phone}</span>
                    </div>
                  </div>

                  <div className="flashcard-portfolio">
                    <div className="portfolio-label">Portfolio</div>
                    <div className="portfolio-links">
                      {applicant.portfolio.map((link, index) => (
                        <span key={index} className="portfolio-link">{link}</span>
                      ))}
                    </div>
                  </div>

                  <div className="flashcard-actions">
                    <button className="flashcard-btn view">View Details</button>
                    {applicant.status === 'pending' || applicant.status === 'new' ? (
                      <>
                        <button className="flashcard-btn accept">Accept</button>
                        <button className="flashcard-btn decline">Decline</button>
                      </>
                    ) : (
                      <button className="flashcard-btn secondary">Details</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Applicants;