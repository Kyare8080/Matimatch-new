import React, { useState, useEffect } from 'react';
import './SeekerMyApplications.css';

const SeekerMyApplications = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'flashcards'

  // Dummy data for sent applications (seeker applying to provider services)
  const [myApplications] = useState([
    {
      id: 1,
      serviceName: 'Professional Logo Design',
      providerName: 'Creative Studio Pro',
      providerAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-16T11:00:00',
      proposedBudget: { amount: 350 },
      status: 'pending',
      serviceBudget: { min: 250, max: 500 },
      message: 'I need a modern logo for my tech startup. Looking for something clean and memorable that works well in both digital and print formats.',
      deadline: '2024-02-15',
      competition: 12,
      serviceDescription: 'Professional logo design with unlimited revisions and brand guidelines',
      requirements: ['Modern Design', 'Vector Format', 'Brand Guidelines'],
      providerRating: 4.8,
      providerLocation: 'San Francisco, CA',
      completedProjects: 156
    },
    {
      id: 2,
      serviceName: 'Website Development & Design',
      providerName: 'WebCraft Solutions',
      providerAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-15T16:30:00',
      proposedBudget: { amount: 1200 },
      status: 'accepted',
      serviceBudget: { min: 800, max: 1500 },
      message: 'I need a responsive e-commerce website for my online store. The site should include payment processing, inventory management, and mobile optimization.',
      deadline: '2024-02-20',
      competition: 8,
      serviceDescription: 'Full-stack web development with React and Node.js',
      requirements: ['Responsive Design', 'E-commerce', 'Payment Integration'],
      providerRating: 4.9,
      providerLocation: 'Austin, TX',
      completedProjects: 89
    },
    {
      id: 3,
      serviceName: 'Digital Marketing Campaign',
      providerName: 'Growth Marketing Hub',
      providerAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-14T08:45:00',
      proposedBudget: { amount: 800 },
      status: 'declined',
      serviceBudget: { min: 600, max: 1000 },
      message: 'Looking for a comprehensive digital marketing strategy including social media, PPC advertising, and content marketing to increase brand awareness.',
      deadline: '2024-03-01',
      competition: 15,
      serviceDescription: 'Complete digital marketing strategy and implementation',
      requirements: ['Social Media', 'PPC Campaigns', 'Content Strategy'],
      providerRating: 4.6,
      providerLocation: 'New York, NY',
      completedProjects: 73
    },
    {
      id: 4,
      serviceName: 'Mobile App Development',
      providerName: 'AppForge Studio',
      providerAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-13T13:10:00',
      proposedBudget: { amount: 2500 },
      status: 'withdrawn',
      serviceBudget: { min: 2000, max: 4000 },
      message: 'I need a cross-platform mobile app for iOS and Android. The app should have user authentication, real-time messaging, and push notifications.',
      deadline: '2024-04-01',
      competition: 6,
      serviceDescription: 'Cross-platform mobile app development with React Native',
      requirements: ['React Native', 'Push Notifications', 'Real-time Features'],
      providerRating: 4.7,
      providerLocation: 'Seattle, WA',
      completedProjects: 34
    },
    {
      id: 5,
      serviceName: 'Content Writing & SEO',
      providerName: 'WordCraft Agency',
      providerAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-12T09:20:00',
      proposedBudget: { amount: 600 },
      status: 'pending',
      serviceBudget: { min: 400, max: 800 },
      message: 'I need SEO-optimized blog content for my business website. Looking for high-quality articles that will improve search rankings and engage readers.',
      deadline: '2024-02-28',
      competition: 18,
      serviceDescription: 'Professional content writing with SEO optimization',
      requirements: ['SEO Writing', 'Industry Knowledge', 'Keyword Research'],
      providerRating: 4.8,
      providerLocation: 'Chicago, IL',
      completedProjects: 127
    },
    {
      id: 6,
      serviceName: 'Brand Identity Package',
      providerName: 'Design Collective',
      providerAvatar: '/api/placeholder/40/40',
      appliedDate: '2024-01-11T14:15:00',
      proposedBudget: { amount: 900 },
      status: 'interview',
      serviceBudget: { min: 700, max: 1200 },
      message: 'I need a complete brand identity including logo, color palette, typography, and brand guidelines for my consulting business.',
      deadline: '2024-03-10',
      competition: 9,
      serviceDescription: 'Complete brand identity design and guidelines',
      requirements: ['Logo Design', 'Brand Guidelines', 'Visual Identity'],
      providerRating: 4.9,
      providerLocation: 'Portland, OR',
      completedProjects: 91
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
          application.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          application.providerName.toLowerCase().includes(searchTerm.toLowerCase());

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
    <div className="seeker-my-applications-container">
      {/* Header Section */}
      <div className="seeker-my-applications-header">
        <div className="header-content">
          <h2>My Applications</h2>
          <p>Track your applications to provider services</p>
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
                    <th>Service</th>
                    <th>Provider</th>
                    <th>Applied Date</th>
                    <th>My Budget</th>
                    <th>Service Budget</th>
                    <th>Competition</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications().map((application) => (
                    <tr key={application.id} className={`table-row ${application.status}`}>
                      <td>
                        <div className="service-cell">
                          <div className="service-name">{application.serviceName}</div>
                          <div className="service-snippet">{application.message.substring(0, 50)}...</div>
                        </div>
                      </td>
                      <td>
                        <div className="provider-cell">
                          <img
                            src={application.providerAvatar}
                            alt={application.providerName}
                            className="provider-photo"
                          />
                          <div className="provider-info">
                            <div className="provider-name">{application.providerName}</div>
                            <div className="provider-stats">⭐ {application.providerRating} • {application.providerLocation}</div>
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
                        <div className="budget-cell">{formatBudget(application.serviceBudget)}</div>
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

                  <div className="flashcard-service">
                    <h3 className="flashcard-service-name">{application.serviceName}</h3>
                    <div className="flashcard-provider">
                      <img
                        src={application.providerAvatar}
                        alt={application.providerName}
                        className="flashcard-provider-avatar"
                      />
                      <div className="flashcard-provider-info">
                        <div className="flashcard-provider-name">{application.providerName}</div>
                        <div className="flashcard-provider-meta">
                          <span>⭐ {application.providerRating}</span>
                          <span>📍 {application.providerLocation}</span>
                          <span>✅ {application.completedProjects} projects</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flashcard-budgets">
                    <div className="flashcard-budget-item">
                      <div className="budget-label">My Budget</div>
                      <div className="budget-amount">{formatBudget(application.proposedBudget)}</div>
                    </div>
                    <div className="flashcard-budget-item">
                      <div className="budget-label">Service Budget</div>
                      <div className="budget-amount">{formatBudget(application.serviceBudget)}</div>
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
                    <div className="description-label">Service Description</div>
                    <p>{application.serviceDescription}</p>
                  </div>

                  <div className="flashcard-requirements">
                    <div className="requirements-label">Requirements</div>
                    <div className="requirements-tags">
                      {application.requirements.map((req, index) => (
                        <span key={index} className="requirement-tag">{req}</span>
                      ))}
                    </div>
                  </div>

                  <div className="flashcard-message">
                    <div className="message-label">My Request</div>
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

export default SeekerMyApplications;