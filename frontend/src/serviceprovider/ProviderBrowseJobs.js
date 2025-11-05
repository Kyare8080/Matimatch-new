import React, { useState, useEffect } from 'react';
import './ProviderBrowseJobsUnique.css';

const ProviderBrowseJobs = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'list'

  // Dummy data for seeker job requests that providers can apply to
  const [jobRequests] = useState([
    {
      id: 1,
      title: 'Home Cleaning Service Needed',
      description: 'Looking for a reliable house cleaning service. Need deep cleaning for a 3-bedroom house including kitchen, bathrooms, and living areas.',
      seekerName: 'Maria Santos',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-16T09:00:00',
      budget: { min: 1500, max: 2500 },
      location: 'Quezon City',
      category: 'Home & Garden',
      subcategory: 'Cleaning Services',
      urgency: 'medium',
      deadline: '2024-01-25',
      requirements: ['Deep Cleaning', 'Eco-friendly Products', 'Weekend Available'],
      seekerRating: 4.6,
      seekerJobsPosted: 12,
      estimatedDuration: '4-6 hours',
      applicants: 8,
      status: 'open',
      isFavorited: false
    },
    {
      id: 2,
      title: 'Wedding Photography Package',
      description: 'Seeking a professional photographer for our wedding ceremony and reception. Need full-day coverage with edited photos delivered within 2 weeks.',
      seekerName: 'John & Lisa Cruz',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-15T14:30:00',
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
      status: 'open',
      isFavorited: true
    },
    {
      id: 3,
      title: 'Laptop Repair Service',
      description: 'My laptop screen is cracked and keyboard is not working properly. Need professional repair with warranty.',
      seekerName: 'Michael Chen',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-14T11:20:00',
      budget: { min: 3000, max: 8000 },
      location: 'Makati',
      category: 'Technology',
      subcategory: 'Computer Repair',
      urgency: 'high',
      deadline: '2024-01-20',
      requirements: ['Hardware Repair', 'Warranty Included', 'Pickup/Delivery'],
      seekerRating: 4.7,
      seekerJobsPosted: 5,
      estimatedDuration: '2-3 days',
      applicants: 12,
      status: 'open',
      isFavorited: false
    },
    {
      id: 4,
      title: 'Website Development for Small Business',
      description: 'Need a professional website for my restaurant. Should include menu, online ordering, and contact information.',
      seekerName: 'Anna Rodriguez',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-13T16:45:00',
      budget: { min: 15000, max: 30000 },
      location: 'Pasig',
      category: 'Technology',
      subcategory: 'Web Development',
      urgency: 'medium',
      deadline: '2024-02-28',
      requirements: ['Responsive Design', 'Online Ordering', 'SEO Optimization'],
      seekerRating: 4.8,
      seekerJobsPosted: 2,
      estimatedDuration: '2-3 weeks',
      applicants: 22,
      status: 'open',
      isFavorited: false
    },
    {
      id: 5,
      title: 'Dog Walking Service',
      description: 'Need someone to walk my golden retriever daily. Must be experienced with large dogs and available weekday mornings.',
      seekerName: 'Sarah Kim',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-12T08:15:00',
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
      status: 'open',
      isFavorited: true
    },
    {
      id: 6,
      title: 'Plumbing Emergency Repair',
      description: 'Kitchen sink is leaking badly and water pressure is very low. Need immediate professional help.',
      seekerName: 'Robert Tan',
      seekerAvatar: '/api/placeholder/40/40',
      postedDate: '2024-01-11T19:30:00',
      budget: { min: 2000, max: 5000 },
      location: 'Paranaque',
      category: 'Home & Garden',
      subcategory: 'Plumbing',
      urgency: 'urgent',
      deadline: '2024-01-12',
      requirements: ['Emergency Service', 'Licensed Plumber', 'Same Day Service'],
      seekerRating: 4.5,
      seekerJobsPosted: 15,
      estimatedDuration: '2-4 hours',
      applicants: 4,
      status: 'closed',
      isFavorited: false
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

  const toggleFavorite = (jobId) => {
    // This would be an API call in real implementation
    console.log(`Toggle favorite for job ${jobId}`);
  };

  const applyToJob = (jobId) => {
    // This would be an API call in real implementation
    console.log(`Apply to job ${jobId}`);
  };

  const filteredJobs = () => {
    return jobRequests
      .filter(job => {
        const matchesSearch =
          job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.seekerName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesCategory = categoryFilter === 'all' || job.category === categoryFilter;
        const matchesLocation = locationFilter === 'all' || job.location.includes(locationFilter);

        const matchesBudget = (() => {
          if (budgetFilter === 'all') return true;
          const maxBudget = job.budget.max;
          switch (budgetFilter) {
            case 'under-5k': return maxBudget < 5000;
            case '5k-15k': return maxBudget >= 5000 && maxBudget <= 15000;
            case '15k-30k': return maxBudget >= 15000 && maxBudget <= 30000;
            case 'over-30k': return maxBudget > 30000;
            default: return true;
          }
        })();

        return matchesSearch && matchesCategory && matchesLocation && matchesBudget;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.postedDate) - new Date(a.postedDate);
        } else if (sortBy === 'budget-high') {
          return b.budget.max - a.budget.max;
        } else if (sortBy === 'budget-low') {
          return a.budget.max - b.budget.max;
        } else if (sortBy === 'urgency') {
          const urgencyOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
          return urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
        }
        return 0;
      });
  };

  return (
    <div className="pr-browse-jobs-container">
      {/* Header Section */}
      <div className="provider-browse-jobs-header">
        <div className="header-content">
          <h2>Browse Job Requests</h2>
          <p>Find and apply to job requests posted by service seekers</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search jobs..."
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
              <option value="latest">Latest First</option>
              <option value="budget-high">Highest Budget</option>
              <option value="budget-low">Lowest Budget</option>
              <option value="urgency">Most Urgent</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="filter-dropdown"
            >
              <option value="all">All Categories</option>
              <option value="Home & Garden">Home & Garden</option>
              <option value="Technology">Technology</option>
              <option value="Events & Entertainment">Events & Entertainment</option>
              <option value="Pets & Animals">Pets & Animals</option>
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="filter-dropdown"
            >
              <option value="all">All Locations</option>
              <option value="Manila">Manila</option>
              <option value="Quezon">Quezon City</option>
              <option value="Makati">Makati</option>
              <option value="BGC">BGC</option>
            </select>

            <select
              value={budgetFilter}
              onChange={(e) => setBudgetFilter(e.target.value)}
              className="filter-dropdown"
            >
              <option value="all">All Budgets</option>
              <option value="under-5k">Under ₱5,000</option>
              <option value="5k-15k">₱5,000 - ₱15,000</option>
              <option value="15k-30k">₱15,000 - ₱30,000</option>
              <option value="over-30k">Over ₱30,000</option>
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
        {filteredJobs().length} job{filteredJobs().length !== 1 ? 's' : ''} found
      </div>

      {/* Content */}
      {filteredJobs().length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>No Jobs Found</h3>
          <p>No job requests match your search criteria. Try adjusting your filters.</p>
          <button className="clear-filters-btn" onClick={() => {
            setSearchTerm('');
            setCategoryFilter('all');
            setLocationFilter('all');
            setBudgetFilter('all');
          }}>
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className={`jobs-content ${viewMode}`}>
          {viewMode === 'cards' ? (
            <div className="jobs-cards-grid">
              {filteredJobs().map((job) => (
                <div key={job.id} className={`job-card ${job.status}`}>
                  <div className="job-card-header">
                    <div className="job-urgency" style={{ color: getUrgencyColor(job.urgency) }}>
                      {getUrgencyIcon(job.urgency)} {job.urgency.toUpperCase()}
                    </div>
                    <div className="job-posted-date">{formatDate(job.postedDate)}</div>
                    <button
                      className={`favorite-btn ${job.isFavorited ? 'favorited' : ''}`}
                      onClick={() => toggleFavorite(job.id)}
                      title={job.isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {job.isFavorited ? '❤️' : '♡'}
                    </button>
                  </div>

                  <div className="job-card-content">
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

                  <div className="job-card-actions">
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
            <div className="jobs-list-container">
              <table className="jobs-list-table">
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Seeker</th>
                    <th>Budget</th>
                    <th>Location</th>
                    <th>Urgency</th>
                    <th>Applicants</th>
                    <th>Deadline</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJobs().map((job) => (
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
                        <div className="deadline-cell">{new Date(job.deadline).toLocaleDateString()}</div>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            className={`list-favorite-btn ${job.isFavorited ? 'favorited' : ''}`}
                            onClick={() => toggleFavorite(job.id)}
                            title={job.isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                          >
                            {job.isFavorited ? '❤️' : '♡'}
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

export default ProviderBrowseJobs;