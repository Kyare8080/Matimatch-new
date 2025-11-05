import React, { useState, useEffect } from 'react';
import './MyApplications.css';

const MyApplications = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'flashcards'

  // Dummy data for sent applications (provider applying to seeker's services)
  const [myApplications] = useState([
    {
      id: 1,
      jobTitle: 'E-commerce Website Development',
      clientName: 'TechStart Inc.',
      clientAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-16T11:00:00',
      proposedBudget: { amount: 1800 },
      status: 'pending',
      jobBudget: { min: 1500, max: 2500 },
      message: 'I propose to build your e-commerce site using React and Node.js with full payment integration. I have experience with Stripe and PayPal APIs.',
      deadline: '2024-02-15',
      competition: 8,
      jobDescription: 'Looking for experienced developer to create modern e-commerce platform',
      requirements: ['React/Node.js', 'Payment Integration', 'Responsive Design'],
      clientRating: 4.2,
      clientLocation: 'San Francisco, CA'
    },
    {
      id: 2,
      jobTitle: 'Brand Identity Design',
      clientName: 'Green Earth Cafe',
      clientAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-15T16:30:00',
      proposedBudget: { amount: 450 },
      status: 'accepted',
      jobBudget: { min: 300, max: 600 },
      message: 'I can create a complete brand identity that reflects your eco-friendly values. Portfolio includes similar cafe projects with organic aesthetics.',
      deadline: '2024-01-25',
      competition: 12,
      jobDescription: 'Seeking creative designer for sustainable cafe brand identity',
      requirements: ['Logo Design', 'Brand Guidelines', 'Eco-friendly Theme'],
      clientRating: 4.7,
      clientLocation: 'Portland, OR'
    },
    {
      id: 3,
      jobTitle: 'SEO Optimization Services',
      clientName: 'Local Fitness Gym',
      clientAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-14T08:45:00',
      proposedBudget: { amount: 350 },
      status: 'declined',
      jobBudget: { min: 200, max: 400 },
      message: 'I can improve your website ranking with proven SEO strategies and monthly reporting. My approach focuses on local SEO for fitness businesses.',
      deadline: '2024-02-01',
      competition: 15,
      jobDescription: 'Need SEO expert to improve local search rankings',
      requirements: ['Local SEO', 'Monthly Reports', 'Keyword Research'],
      clientRating: 4.0,
      clientLocation: 'Denver, CO'
    },
    {
      id: 4,
      jobTitle: 'Photography for Product Catalog',
      clientName: 'Fashion Boutique',
      clientAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-13T13:10:00',
      proposedBudget: { amount: 600 },
      status: 'withdrawn',
      jobBudget: { min: 400, max: 800 },
      message: 'I specialize in fashion photography and can provide high-quality product images. My studio has professional lighting setup for clothing photography.',
      deadline: '2024-01-30',
      competition: 6,
      jobDescription: 'Professional photographer needed for fashion product shoot',
      requirements: ['Studio Setup', 'Fashion Experience', 'High-res Images'],
      clientRating: 4.5,
      clientLocation: 'New York, NY'
    },
    {
      id: 5,
      jobTitle: 'Mobile Game Development',
      clientName: 'Indie Game Studio',
      clientAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-12T09:20:00',
      proposedBudget: { amount: 2200 },
      status: 'pending',
      jobBudget: { min: 2000, max: 3000 },
      message: 'I can develop your mobile game using Unity with cross-platform compatibility. Experience includes puzzle games and casual mobile titles.',
      deadline: '2024-03-01',
      competition: 11,
      jobDescription: 'Seeking Unity developer for casual mobile game',
      requirements: ['Unity 3D', 'Mobile Optimization', 'Cross-platform'],
      clientRating: 4.8,
      clientLocation: 'Austin, TX'
    },
    {
      id: 6,
      jobTitle: 'Digital Marketing Campaign',
      clientName: 'Tech Startup',
      clientAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-11T14:15:00',
      proposedBudget: { amount: 800 },
      status: 'interview',
      jobBudget: { min: 700, max: 1200 },
      message: 'I can create comprehensive digital marketing strategy including social media, PPC, and content marketing. ROI-focused approach with detailed analytics.',
      deadline: '2024-02-10',
      competition: 9,
      jobDescription: 'Need digital marketer for product launch campaign',
      requirements: ['PPC Management', 'Social Media', 'Analytics'],
      clientRating: 4.3,
      clientLocation: 'Seattle, WA'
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
    } else if (budget.amount) {
      return `$${budget.amount}`;
    }
    return 'Not specified';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return '🟡';
      case 'accepted': return '🟢';
      case 'declined': return '🔴';
      case 'withdrawn': return '⚫';
      case 'interview': return '🔵';
      default: return '⚪';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'declined': return 'Declined';
      case 'withdrawn': return 'Withdrawn';
      case 'interview': return 'Interview';
      default: return 'Unknown';
    }
  };

  const filteredApplications = () => {
    return myApplications
      .filter(application => {
        const matchesSearch =
          application.jobTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
          application.clientName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || application.status === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.appliedDate) - new Date(a.appliedDate);
        }
        return 0;
      });
  };

  return (
    <div className="my-applications-container">
      {/* Header Section - Following JobPostings pattern */}
      <div className="my-applications-header">
        <div className="header-content">
          <h2>My Applications</h2>
          <p>Track your applications to seeker services</p>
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
              <option value="withdrawn">Withdrawn</option>
              <option value="interview">Interview</option>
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
        <div className="applications-table-container">
          {filteredApplications().length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📤</div>
              <h3>No Applications Found</h3>
              <p>You haven't applied to any services yet, or no applications match your search criteria.</p>
              <button className="browse-services-btn">Browse Services</button>
            </div>
          ) : (
            <div className="applications-table">
              <table>
                <thead>
                  <tr>
                    <th>Job/Service</th>
                    <th>Client</th>
                    <th>Applied Date</th>
                    <th>My Proposal</th>
                    <th>Job Budget</th>
                    <th>Competition</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications().map((application) => (
                    <tr key={application.id} className={`table-row ${application.status}`}>
                      <td>
                        <div className="job-cell">
                          <div className="job-title">{application.jobTitle}</div>
                          <div className="job-snippet">{application.message.substring(0, 50)}...</div>
                        </div>
                      </td>
                      <td>
                        <div className="client-cell">
                          <img
                            src={application.clientAvatar}
                            alt={application.clientName}
                            className="client-photo"
                          />
                          <div className="client-info">
                            <div className="client-name">{application.clientName}</div>
                            <div className="client-stats">⭐ {application.clientRating} • {application.clientLocation}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="date-cell">{formatDate(application.appliedDate)}</div>
                      </td>
                      <td>
                        <div className="budget-cell">{formatBudget(application.proposedBudget)}</div>
                      </td>
                      <td>
                        <div className="budget-cell">{formatBudget(application.jobBudget)}</div>
                      </td>
                      <td>
                        <div className="competition-cell">
                          <span>👥 {application.competition}</span>
                          <div className="deadline">📅 {new Date(application.deadline).toLocaleDateString()}</div>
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
                          {application.status === 'pending' ? (
                            <>
                              <button className="table-btn edit">Edit</button>
                              <button className="table-btn withdraw">Withdraw</button>
                            </>
                          ) : application.status === 'accepted' ? (
                            <button className="table-btn start">Start</button>
                          ) : application.status === 'interview' ? (
                            <button className="table-btn interview">Interview</button>
                          ) : (
                            <button className="table-btn secondary">Result</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="applications-flashcards-content">
          {filteredApplications().length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🗃️</div>
              <h3>No Applications Found</h3>
              <p>You haven't applied to any services yet, or no applications match your search criteria.</p>
              <button className="browse-services-btn">Browse Services</button>
            </div>
          ) : (
            <div className="applications-flashcards-grid">
              {filteredApplications().map((application) => (
                <div key={application.id} className={`application-flashcard ${application.status}`}>
                  <div className="flashcard-header">
                    <div className={`flashcard-status ${application.status}`}>
                      {getStatusIcon(application.status)} {getStatusText(application.status)}
                    </div>
                    <div className="flashcard-date">{formatDate(application.appliedDate)}</div>
                  </div>

                  <div className="flashcard-job">
                    <h3 className="flashcard-job-title">{application.jobTitle}</h3>
                    <div className="flashcard-client">
                      <img
                        src={application.clientAvatar}
                        alt={application.clientName}
                        className="flashcard-client-avatar"
                      />
                      <div className="flashcard-client-info">
                        <div className="flashcard-client-name">{application.clientName}</div>
                        <div className="flashcard-client-meta">
                          <span>⭐ {application.clientRating}</span>
                          <span>📍 {application.clientLocation}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flashcard-budgets">
                    <div className="flashcard-budget-item">
                      <div className="budget-label">My Proposal</div>
                      <div className="budget-amount">{formatBudget(application.proposedBudget)}</div>
                    </div>
                    <div className="flashcard-budget-item">
                      <div className="budget-label">Job Budget</div>
                      <div className="budget-amount">{formatBudget(application.jobBudget)}</div>
                    </div>
                  </div>

                  <div className="flashcard-competition">
                    <div className="competition-item">
                      <span>👥 {application.competition} applicants</span>
                    </div>
                    <div className="competition-item">
                      <span>📅 Due: {new Date(application.deadline).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flashcard-description">
                    <div className="description-label">Job Description</div>
                    <p>{application.jobDescription}</p>
                  </div>

                  <div className="flashcard-requirements">
                    <div className="requirements-label">Required Skills</div>
                    <div className="requirements-tags">
                      {application.requirements.map((req, index) => (
                        <span key={index} className="requirement-tag">{req}</span>
                      ))}
                    </div>
                  </div>

                  <div className="flashcard-proposal">
                    <div className="proposal-label">My Proposal</div>
                    <p>{application.message}</p>
                  </div>

                  <div className="flashcard-actions">
                    <button className="flashcard-action-btn view">View Details</button>
                    {application.status === 'pending' ? (
                      <>
                        <button className="flashcard-action-btn edit">Edit</button>
                        <button className="flashcard-action-btn withdraw">Withdraw</button>
                      </>
                    ) : application.status === 'accepted' ? (
                      <button className="flashcard-action-btn start">Start Project</button>
                    ) : application.status === 'interview' ? (
                      <button className="flashcard-action-btn interview">Interview</button>
                    ) : (
                      <button className="flashcard-action-btn secondary">View Result</button>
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

export default MyApplications;