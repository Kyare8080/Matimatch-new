import React, { useState, useEffect } from 'react';
import './SeekerApplicantsUnique.css';

const SeekerApplicants = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedApplicants, setSelectedApplicants] = useState([]);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'flashcards'

  // Dummy data for received applications (providers applying to seeker's job requests)
  const [applicants] = useState([
    {
      id: 1,
      applicantName: 'Alex Martinez',
      applicantAvatar: '/api/placeholder/40/40',
      requestTitle: 'Website Development for Startup',
      appliedDate: '2024-01-15T10:30:00',
      proposedBudget: { min: 1200, max: 1800 },
      status: 'pending',
      message: 'I can develop your startup website using modern React and Node.js. My experience includes building 15+ startup websites with focus on conversion optimization.',
      portfolio: ['GitHub Profile', 'Personal Website'],
      rating: 4.7,
      completedJobs: 32,
      phone: '+1-555-0123',
      email: 'alex.martinez@email.com',
      location: 'Austin, TX',
      specialties: ['React', 'Node.js', 'UI/UX Design']
    },
    {
      id: 2,
      applicantName: 'Maya Patel',
      applicantAvatar: '/api/placeholder/40/40',
      requestTitle: 'Brand Logo Design',
      appliedDate: '2024-01-14T15:45:00',
      proposedBudget: { min: 300, max: 500 },
      status: 'accepted',
      message: 'I specialize in creating memorable brand identities for tech startups. My design process includes 3 concepts, unlimited revisions, and brand guidelines.',
      portfolio: ['Dribbble Profile', 'Instagram Portfolio'],
      rating: 4.9,
      completedJobs: 67,
      phone: '+1-555-0456',
      email: 'maya.patel@email.com',
      location: 'San Francisco, CA',
      specialties: ['Brand Design', 'Logo Creation', 'Visual Identity']
    },
    {
      id: 3,
      applicantName: 'Jordan Kim',
      applicantAvatar: '/api/placeholder/40/40',
      requestTitle: 'Social Media Marketing Campaign',
      appliedDate: '2024-01-13T09:15:00',
      proposedBudget: { min: 600, max: 900 },
      status: 'declined',
      message: 'I can create comprehensive social media strategies that increase engagement by 200%. My campaigns focus on authentic storytelling and data-driven content.',
      portfolio: ['LinkedIn Case Studies', 'Marketing Results'],
      rating: 4.6,
      completedJobs: 28,
      phone: '+1-555-0789',
      email: 'jordan.kim@email.com',
      location: 'New York, NY',
      specialties: ['Social Media', 'Content Strategy', 'Analytics']
    },
    {
      id: 4,
      applicantName: 'Carlos Rodriguez',
      applicantAvatar: '/api/placeholder/40/40',
      requestTitle: 'Mobile App Development',
      appliedDate: '2024-01-12T14:20:00',
      proposedBudget: { min: 2500, max: 4000 },
      status: 'new',
      message: 'I develop native iOS and Android apps with focus on user experience. My apps have achieved 4.8+ star ratings on app stores with 100k+ downloads.',
      portfolio: ['App Store Portfolio', 'GitHub Projects'],
      rating: 4.8,
      completedJobs: 19,
      phone: '+1-555-0321',
      email: 'carlos.rodriguez@email.com',
      location: 'Miami, FL',
      specialties: ['iOS Development', 'Android Development', 'React Native']
    },
    {
      id: 5,
      applicantName: 'Priya Sharma',
      applicantAvatar: '/api/placeholder/40/40',
      requestTitle: 'Content Writing & SEO',
      appliedDate: '2024-01-11T11:30:00',
      proposedBudget: { min: 400, max: 600 },
      status: 'pending',
      message: 'I create SEO-optimized content that ranks on Google. My articles have generated 2M+ organic views for clients across various industries.',
      portfolio: ['Medium Articles', 'Client Results'],
      rating: 4.7,
      completedJobs: 84,
      phone: '+1-555-0654',
      email: 'priya.sharma@email.com',
      location: 'Denver, CO',
      specialties: ['Content Writing', 'SEO', 'Copywriting']
    },
    {
      id: 6,
      applicantName: 'Ryan Cooper',
      applicantAvatar: '/api/placeholder/40/40',
      requestTitle: 'Video Production Services',
      appliedDate: '2024-01-10T16:45:00',
      proposedBudget: { min: 800, max: 1200 },
      status: 'interview',
      message: 'I produce high-quality promotional videos that convert. My videos have helped clients increase sales by 150% with cinematic storytelling approach.',
      portfolio: ['Vimeo Showcase', 'Client Testimonials'],
      rating: 4.9,
      completedJobs: 45,
      phone: '+1-555-0987',
      email: 'ryan.cooper@email.com',
      location: 'Los Angeles, CA',
      specialties: ['Video Production', 'Motion Graphics', 'Editing']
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
      case 'interview': return '🔵';
      default: return '⚪';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'declined': return 'Declined';
      case 'new': return 'New';
      case 'interview': return 'Interview';
      default: return 'Unknown';
    }
  };

  const filteredApplicants = () => {
    return applicants
      .filter(applicant => {
        const matchesSearch =
          applicant.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          applicant.requestTitle.toLowerCase().includes(searchTerm.toLowerCase());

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
    <div className="sk-applicants-container">
      {/* Header Section */}
      <div className="sk-applicants-header">
        <div className="header-content">
          <h2>Applicants</h2>
          <p>Manage providers who applied to your job requests</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search applicants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="sk-applicants-search-input"
              />
              {searchTerm && (
                <button
                  className="sk-applicants-clear-search-btn"
                  onClick={() => setSearchTerm('')}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <button
            className="sk-applicants-search-input-button"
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
              className="sk-applicants-filter-dropdown"
            >
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="sk-applicants-filter-dropdown"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="declined">Declined</option>
              <option value="new">New</option>
              <option value="interview">Interview</option>
            </select>
          </div>

          <div className="view-toggle">
            <button
              className={`sk-applicants-view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              📊
            </button>
            <button
              className={`sk-applicants-view-toggle-btn ${viewMode === 'flashcards' ? 'active' : ''}`}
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
        <div className="seeker-applicants-table-container">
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

          <div className="seeker-applicants-table">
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
                  <th>Request</th>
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
                        <div className="request-cell">
                          <div className="request-title">{applicant.requestTitle}</div>
                          <div className="request-snippet">{applicant.message.substring(0, 60)}...</div>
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
        <div className="seeker-applicants-flashcards-container">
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
            <div className="seeker-applicants-flashcards-grid">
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

                  <div className="flashcard-request">
                    <h4 className="flashcard-request-title">{applicant.requestTitle}</h4>
                    <p className="flashcard-message">{applicant.message}</p>
                  </div>

                  <div className="flashcard-budget">
                    <div className="budget-label">Proposed Budget</div>
                    <div className="budget-amount">{formatBudget(applicant.proposedBudget)}</div>
                  </div>

                  <div className="flashcard-specialties">
                    <div className="specialties-label">Specialties</div>
                    <div className="specialties-tags">
                      {applicant.specialties.map((specialty, index) => (
                        <span key={index} className="specialty-tag">{specialty}</span>
                      ))}
                    </div>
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

export default SeekerApplicants;