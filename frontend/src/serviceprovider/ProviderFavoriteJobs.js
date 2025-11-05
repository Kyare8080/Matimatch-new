import React, { useState, useEffect } from 'react';
import './ProviderFavoriteJobsUnique.css';

const ProviderFavoriteJobs = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'list'

  // Dummy data for favorited job requests
  const [favoriteJobs] = useState([
    {
      id: 2,
      title: 'Wedding Photography Package',
      description: 'Seeking a professional photographer for our wedding ceremony and reception. Need full-day coverage with edited photos delivered within 2 weeks.',
      seekerName: 'John & Lisa Cruz',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-15T14:30:00',
      favoritedDate: '2024-01-15T15:00:00',
      budget: { min: 25000, max: 40000 },
      location: 'Manila',
      category: 'Events & Entertainment',
      subcategory: 'Photography',
      urgency: 'high',
      deadline: '2024-02-14',
      requirements: ['Full Day Coverage', 'Photo Editing', 'Digital Gallery'],
      seekerRating: 4.9,
      seekerJobsPosted: 3,
      estimatedDuration: '8-10 hours',
      applicants: 15,
      status: 'open'
    },
    {
      id: 5,
      title: 'Dog Walking Service',
      description: 'Need someone to walk my golden retriever daily. Must be experienced with large dogs and available weekday mornings.',
      seekerName: 'Sarah Kim',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-12T08:15:00',
      favoritedDate: '2024-01-12T10:30:00',
      budget: { min: 200, max: 400 },
      location: 'BGC, Taguig',
      category: 'Pets & Animals',
      subcategory: 'Pet Care',
      urgency: 'low',
      deadline: '2024-01-30',
      requirements: ['Large Dog Experience', 'Morning Availability', 'Regular Schedule'],
      seekerRating: 4.9,
      seekerJobsPosted: 8,
      estimatedDuration: '1 hour daily',
      applicants: 6,
      status: 'open'
    },
    {
      id: 7,
      title: 'Logo Design for Tech Startup',
      description: 'Looking for a creative logo designer for our new tech startup. Need modern, professional design that works across digital and print media.',
      seekerName: 'David Park',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-10T12:00:00',
      favoritedDate: '2024-01-10T16:45:00',
      budget: { min: 5000, max: 12000 },
      location: 'Makati',
      category: 'Design & Creative',
      subcategory: 'Logo Design',
      urgency: 'medium',
      deadline: '2024-02-05',
      requirements: ['Vector Format', 'Multiple Concepts', 'Brand Guidelines'],
      seekerRating: 4.7,
      seekerJobsPosted: 4,
      estimatedDuration: '1-2 weeks',
      applicants: 18,
      status: 'open'
    },
    {
      id: 8,
      title: 'Social Media Management',
      description: 'Need experienced social media manager for restaurant chain. Handle Facebook, Instagram, and TikTok accounts with daily posting and engagement.',
      seekerName: 'Restaurant Group Inc.',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-09T14:20:00',
      favoritedDate: '2024-01-09T18:15:00',
      budget: { min: 15000, max: 25000 },
      location: 'Quezon City',
      category: 'Marketing',
      subcategory: 'Social Media',
      urgency: 'high',
      deadline: '2024-01-25',
      requirements: ['Content Creation', 'Analytics Reporting', 'Community Management'],
      seekerRating: 4.8,
      seekerJobsPosted: 6,
      estimatedDuration: 'Ongoing',
      applicants: 24,
      status: 'open'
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
    return `₱${budget.min.toLocaleString()} - ₱${budget.max.toLocaleString()}`;
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'urgent': return '#dc2626';
      case 'high': return '#ea580c';
      case 'medium': return '#d97706';
      case 'low': return '#16a34a';
      default: return '#6b7280';
    }
  };

  const getUrgencyIcon = (urgency) => {
    switch (urgency) {
      case 'urgent': return '🔥';
      case 'high': return '⚡';
      case 'medium': return '⏰';
      case 'low': return '📅';
      default: return '⏳';
    }
  };

  const removeFavorite = (jobId) => {
    // This would be an API call in real implementation
    console.log(`Remove favorite for job ${jobId}`);
  };

  const applyToJob = (jobId) => {
    // This would be an API call in real implementation
    console.log(`Apply to job ${jobId}`);
  };

  const filteredFavorites = () => {
    return favoriteJobs
      .filter(job => {
        const matchesSearch =
          job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.seekerName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesCategory = categoryFilter === 'all' || job.category === categoryFilter;

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.favoritedDate) - new Date(a.favoritedDate);
        } else if (sortBy === 'budget-high') {
          return b.budget.max - a.budget.max;
        } else if (sortBy === 'budget-low') {
          return a.budget.max - b.budget.max;
        } else if (sortBy === 'deadline') {
          return new Date(a.deadline) - new Date(b.deadline);
        }
        return 0;
      });
  };

  return (
    <div className="pr-favorite-jobs-container">
      {/* Header Section */}
      <div className="provider-favorite-jobs-header">
        <div className="header-content">
          <h2>Favorite Jobs</h2>
          <p>Your saved job requests from service seekers</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search favorites..."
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

          <div className="filter-controls">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-dropdown"
            >
              <option value="latest">Recently Added</option>
              <option value="budget-high">Highest Budget</option>
              <option value="budget-low">Lowest Budget</option>
              <option value="deadline">Earliest Deadline</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="filter-dropdown"
            >
              <option value="all">All Categories</option>
              <option value="Events & Entertainment">Events & Entertainment</option>
              <option value="Pets & Animals">Pets & Animals</option>
              <option value="Design & Creative">Design & Creative</option>
              <option value="Marketing">Marketing</option>
            </select>
          </div>

          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => setViewMode('cards')}
              title="Cards View"
            >
              🗃️
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
            >
              📊
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="results-count">
        {filteredFavorites().length} favorite job{filteredFavorites().length !== 1 ? 's' : ''}
      </div>

      {/* Content */}
      {filteredFavorites().length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">❤️</div>
          <h3>No Favorite Jobs</h3>
          <p>You haven't saved any job requests yet. Start browsing and add jobs to your favorites!</p>
          <button className="browse-jobs-btn">Browse Jobs</button>
        </div>
      ) : (
        <div className={`favorites-content ${viewMode}`}>
          {viewMode === 'cards' ? (
            <div className="favorites-cards-grid">
              {filteredFavorites().map((job) => (
                <div key={job.id} className={`favorite-card ${job.status}`}>
                  <div className="favorite-card-header">
                    <div className="job-urgency" style={{ color: getUrgencyColor(job.urgency) }}>
                      {getUrgencyIcon(job.urgency)} {job.urgency.toUpperCase()}
                    </div>
                    <div className="favorited-date">
                      ❤️ Added {formatDate(job.favoritedDate)}
                    </div>
                    <button
                      className="remove-favorite-btn"
                      onClick={() => removeFavorite(job.id)}
                      title="Remove from favorites"
                    >
                      🗑️
                    </button>
                  </div>

                  <div className="favorite-card-content">
                    <h3 className="job-title">{job.title}</h3>
                    <p className="job-description">{job.description}</p>

                    <div className="job-details">
                      <div className="job-detail-item">
                        <span className="detail-label">Budget:</span>
                        <span className="detail-value budget">{formatBudget(job.budget)}</span>
                      </div>
                      <div className="job-detail-item">
                        <span className="detail-label">Location:</span>
                        <span className="detail-value">{job.location}</span>
                      </div>
                      <div className="job-detail-item">
                        <span className="detail-label">Duration:</span>
                        <span className="detail-value">{job.estimatedDuration}</span>
                      </div>
                      <div className="job-detail-item">
                        <span className="detail-label">Deadline:</span>
                        <span className="detail-value">{new Date(job.deadline).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="job-requirements">
                      <div className="requirements-label">Requirements:</div>
                      <div className="requirements-tags">
                        {job.requirements.map((req, index) => (
                          <span key={index} className="requirement-tag">{req}</span>
                        ))}
                      </div>
                    </div>

                    <div className="job-seeker-info">
                      <img
                        src={job.seekerAvatar}
                        alt={job.seekerName}
                        className="seeker-avatar"
                      />
                      <div className="seeker-details">
                        <div className="seeker-name">{job.seekerName}</div>
                        <div className="seeker-stats">
                          <span>⭐ {job.seekerRating}</span>
                          <span>📋 {job.seekerJobsPosted} jobs posted</span>
                        </div>
                      </div>
                    </div>

                    <div className="job-competition">
                      <span>👥 {job.applicants} applicant{job.applicants !== 1 ? 's' : ''}</span>
                    </div>
                  </div>

                  <div className="favorite-card-actions">
                    <button className="action-btn view-btn">View Details</button>
                    {job.status === 'open' ? (
                      <button
                        className="action-btn apply-btn"
                        onClick={() => applyToJob(job.id)}
                      >
                        Apply Now
                      </button>
                    ) : (
                      <button className="action-btn closed-btn" disabled>
                        Closed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="favorites-list-container">
              <table className="favorites-list-table">
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Seeker</th>
                    <th>Budget</th>
                    <th>Location</th>
                    <th>Urgency</th>
                    <th>Applicants</th>
                    <th>Added</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFavorites().map((job) => (
                    <tr key={job.id} className={`list-row ${job.status}`}>
                      <td>
                        <div className="job-cell">
                          <div className="job-title">{job.title}</div>
                          <div className="job-category">{job.category} • {job.subcategory}</div>
                        </div>
                      </td>
                      <td>
                        <div className="seeker-cell">
                          <img src={job.seekerAvatar} alt={job.seekerName} className="seeker-photo" />
                          <div className="seeker-info">
                            <div className="seeker-name">{job.seekerName}</div>
                            <div className="seeker-rating">⭐ {job.seekerRating}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="budget-cell">{formatBudget(job.budget)}</div>
                      </td>
                      <td>
                        <div className="location-cell">{job.location}</div>
                      </td>
                      <td>
                        <div className="urgency-cell" style={{ color: getUrgencyColor(job.urgency) }}>
                          {getUrgencyIcon(job.urgency)} {job.urgency}
                        </div>
                      </td>
                      <td>
                        <div className="applicants-cell">👥 {job.applicants}</div>
                      </td>
                      <td>
                        <div className="favorited-cell">{formatDate(job.favoritedDate)}</div>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            className="list-remove-btn"
                            onClick={() => removeFavorite(job.id)}
                            title="Remove from favorites"
                          >
                            🗑️
                          </button>
                          <button className="list-action-btn view">View</button>
                          {job.status === 'open' ? (
                            <button
                              className="list-action-btn apply"
                              onClick={() => applyToJob(job.id)}
                            >
                              Apply
                            </button>
                          ) : (
                            <button className="list-action-btn closed" disabled>
                              Closed
                            </button>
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
      )}
    </div>
  );
};

export default ProviderFavoriteJobs;