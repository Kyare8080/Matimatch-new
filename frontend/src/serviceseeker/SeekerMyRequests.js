/**
 * Seeker My Requests Component
 * Displays all job posts the seeker has applied to
 */
import React, { useState, useEffect } from 'react';
import ServiceRequestsService from './ServiceRequestsService';
import './SeekerMyRequests.css';

export default function SeekerMyRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [stats, setStats] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawRequestId, setWithdrawRequestId] = useState(null);

  const requestsService = new ServiceRequestsService();

  useEffect(() => {
    fetchRequests();
    fetchStats();
  }, [statusFilter]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await requestsService.getMyRequests(statusFilter);
      setRequests(data);
      console.log('📋 Fetched requests:', data);
    } catch (err) {
      console.error('Error fetching requests:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const statsData = await requestsService.getStats();
      setStats(statsData);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const handleWithdrawClick = (requestId) => {
    setWithdrawRequestId(requestId);
    setShowWithdrawModal(true);
  };

  const handleWithdrawConfirm = async () => {
    try {
      await requestsService.withdrawApplication(withdrawRequestId);
      setShowWithdrawModal(false);
      setWithdrawRequestId(null);
      fetchRequests();
      fetchStats();
      // Show success notification
      setError(null);
    } catch (err) {
      console.error('Error withdrawing application:', err);
      setError(err.message);
      setShowWithdrawModal(false);
    }
  };

  const handleWithdrawCancel = () => {
    setShowWithdrawModal(false);
    setWithdrawRequestId(null);
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowDetailsModal(true);
  };

  const getImageUrl = (images) => {
    console.log('🖼️ Image data:', images, 'Type:', typeof images, 'Is Array:', Array.isArray(images));

    if (!images) {
      console.log('❌ No images provided');
      return null;
    }

    // Handle array of images
    if (Array.isArray(images)) {
      if (images.length === 0) {
        console.log('❌ Empty images array');
        return null;
      }
      const firstImage = images[0];
      const url = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/job-images/${firstImage}`;
      console.log('✅ Image URL (array):', url);
      return url;
    }

    // Handle single image string
    if (typeof images === 'string' && images.length > 0) {
      const url = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/job-images/${images}`;
      console.log('✅ Image URL (string):', url);
      return url;
    }

    console.log('❌ Invalid image format');
    return null;
  };

  if (loading) {
    return (
      <div className="my-requests-container">
        <div className="loading-spinner">Loading your applications...</div>
      </div>
    );
  }

  return (
    <div className="my-requests-container">
      <div className="my-requests-header">
        <h2>My Requests</h2>
        <p className="subtitle">Track all your job applications</p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Applications</div>
          </div>
          <div className="stat-card pending">
            <div className="stat-value">{stats.pending}</div>
            <div className="stat-label">Pending</div>
          </div>
          <div className="stat-card accepted">
            <div className="stat-value">{stats.accepted}</div>
            <div className="stat-label">Accepted</div>
          </div>
          <div className="stat-card rejected">
            <div className="stat-value">{stats.rejected}</div>
            <div className="stat-label">Rejected</div>
          </div>
        </div>
      )}

      {/* Status Filter & View Toggle */}
      <div className="filter-section">
        <div className="filter-tabs">
          <button
            className={`filter-tab ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({stats?.total || 0})
          </button>
          <button
            className={`filter-tab ${statusFilter === 'pending' ? 'active' : ''}`}
            onClick={() => setStatusFilter('pending')}
          >
            Pending ({stats?.pending || 0})
          </button>
          <button
            className={`filter-tab ${statusFilter === 'viewed' ? 'active' : ''}`}
            onClick={() => setStatusFilter('viewed')}
          >
            Viewed ({stats?.viewed || 0})
          </button>
          <button
            className={`filter-tab ${statusFilter === 'accepted' ? 'active' : ''}`}
            onClick={() => setStatusFilter('accepted')}
          >
            Accepted ({stats?.accepted || 0})
          </button>
          <button
            className={`filter-tab ${statusFilter === 'rejected' ? 'active' : ''}`}
            onClick={() => setStatusFilter('rejected')}
          >
            Rejected ({stats?.rejected || 0})
          </button>
        </div>

        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
            onClick={() => setViewMode('cards')}
            title="Card View"
          >
            <span className="icon">▦</span>
          </button>
          <button
            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Table View"
          >
            <span className="icon">☰</span>
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      {/* Requests List */}
      {requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>No Applications Yet</h3>
          <p>
            {statusFilter === 'all'
              ? 'You haven\'t applied to any job posts yet. Browse available services to get started!'
              : `You don't have any ${statusFilter} applications.`}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="requests-grid">
          {requests.map((request) => (
            <div key={request.request_id} className="request-card">
              <div className="request-card-header">
                <div className="request-status-badge">
                  <span className={`status-dot ${request.status}`}></span>
                  {requestsService.getStatusText(request.status)}
                </div>
                <div className="request-date">
                  {requestsService.formatDate(request.created_at)}
                </div>
              </div>

              <div className="request-card-body">
                {/* Job Details - No image in card */}
                <div className="job-info">
                  <h3 className="job-title">{request.job_title}</h3>
                  <div className="job-meta">
                    <span className="category-badge">
                      {request.category_name} › {request.subcategory_name}
                    </span>
                    <span className="location-badge">
                      📍 {request.provider_city}, {request.provider_barangay}
                    </span>
                  </div>
                  {request.base_price && (
                    <div className="price-tag">
                      {requestsService.formatPrice(request.base_price)}
                    </div>
                  )}
                </div>

                {/* Provider Info */}
                <div className="provider-info">
                  <div className="provider-avatar">
                    {request.provider_profile_picture ? (
                      <img
                        src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/profile-pictures/${request.provider_profile_picture}`}
                        alt={`${request.provider_first_name} ${request.provider_last_name}`}
                      />
                    ) : (
                      <div className="avatar-placeholder">
                        {request.provider_first_name?.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="provider-details">
                    <div className="provider-name">
                      {request.provider_first_name} {request.provider_last_name}
                    </div>
                    <div className="provider-label">Service Provider</div>
                  </div>
                </div>
              </div>

              <div className="request-card-actions">
                <button
                  className="btn-secondary"
                  onClick={() => handleViewDetails(request)}
                >
                  View Details
                </button>
                {request.status === 'pending' && (
                  <button
                    className="btn-danger"
                    onClick={() => handleWithdrawClick(request.request_id)}
                  >
                    Withdraw
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="requests-table-container">
          <table className="requests-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Provider</th>
                <th>Category</th>
                <th>Status</th>
                <th>Applied On</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.request_id} className={`status-row-${request.status}`}>
                  <td>
                    <div className="table-job-info">
                      {getImageUrl(request.images) && (
                        <img
                          src={getImageUrl(request.images)}
                          alt={request.job_title}
                          className="table-job-thumbnail"
                        />
                      )}
                      <div>
                        <div className="table-job-title">{request.job_title}</div>
                        <div className="table-job-location">
                          📍 {request.provider_city}, {request.provider_barangay}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="table-provider-info">
                      {request.provider_profile_picture ? (
                        <img
                          src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/profile-pictures/${request.provider_profile_picture}`}
                          alt="Provider"
                          className="table-provider-avatar"
                        />
                      ) : (
                        <div className="table-avatar-placeholder">
                          {request.provider_first_name?.charAt(0) || 'P'}
                        </div>
                      )}
                      <span>{request.provider_first_name} {request.provider_last_name}</span>
                    </div>
                  </td>
                  <td>
                    <div className="table-category">
                      {request.category_name}
                      <span className="table-subcategory">› {request.subcategory_name}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`table-status-badge ${request.status}`}>
                      {requestsService.getStatusText(request.status)}
                    </span>
                  </td>
                  <td>
                    <div className="table-date">
                      {requestsService.formatDate(request.created_at)}
                    </div>
                  </td>
                  <td>
                    <div className="table-price">
                      {request.base_price ? requestsService.formatPrice(request.base_price) : 'N/A'}
                    </div>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="table-btn-view"
                        onClick={() => handleViewDetails(request)}
                        title="View Details"
                      >
                        👁️
                      </button>
                      {request.status === 'pending' && (
                        <button
                          className="table-btn-withdraw"
                          onClick={() => handleWithdrawClick(request.request_id)}
                          title="Withdraw Application"
                        >
                          ✖️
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

      {/* Details Modal */}
      {showDetailsModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Application Details</h2>
              <button className="close-btn" onClick={() => setShowDetailsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {/* Job Post Title & Image */}
              <div className="detail-section">
                <h3>{selectedRequest.job_title}</h3>
                {selectedRequest.images && selectedRequest.images.length > 0 ? (
                  <div className="modal-image-container">
                    <img
                      src={getImageUrl(selectedRequest.images)}
                      alt={selectedRequest.job_title}
                      className="modal-job-image"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = '<div class="modal-image-placeholder"><span class="placeholder-icon">📋</span><p>No image available</p></div>';
                      }}
                    />
                  </div>
                ) : (
                  <div className="modal-image-container">
                    <div className="modal-image-placeholder">
                      <span className="placeholder-icon">📋</span>
                      <p>No image available</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Job Description */}
              <div className="detail-section">
                <h4>Job Description</h4>
                <p className="job-description">{selectedRequest.job_description}</p>
              </div>

              {/* Provider Information */}
              <div className="detail-section">
                <h4>Service Provider</h4>
                <div className="modal-provider-info">
                  <div className="modal-provider-avatar">
                    {selectedRequest.provider_profile_picture ? (
                      <img
                        src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/profile-pictures/${selectedRequest.provider_profile_picture}`}
                        alt={`${selectedRequest.provider_first_name} ${selectedRequest.provider_last_name}`}
                      />
                    ) : (
                      <div className="avatar-placeholder">
                        {selectedRequest.provider_first_name?.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="modal-provider-details">
                    <div className="modal-provider-name">
                      {selectedRequest.provider_first_name} {selectedRequest.provider_last_name}
                    </div>
                    <div className="modal-provider-location">
                      📍 {selectedRequest.provider_city}, {selectedRequest.provider_barangay}
                    </div>
                  </div>
                </div>
              </div>

              {/* Category & Price */}
              <div className="detail-section">
                <h4>Category</h4>
                <p>{selectedRequest.category_name} › {selectedRequest.subcategory_name}</p>
              </div>

              {selectedRequest.base_price && (
                <div className="detail-section">
                  <h4>Price</h4>
                  <p>{requestsService.formatPrice(selectedRequest.base_price)}</p>
                </div>
              )}

              {selectedRequest.service_location && (
                <div className="detail-section">
                  <h4>Service Location</h4>
                  <p style={{textTransform: 'capitalize'}}>{selectedRequest.service_location.replace('_', ' ')}</p>
                </div>
              )}

              {/* Application Status */}
              <div className="detail-section">
                <h4>Application Status</h4>
                <div className={`status-badge ${selectedRequest.status}`}>
                  {requestsService.getStatusText(selectedRequest.status)}
                </div>
              </div>

              {/* Application Message */}
              {selectedRequest.message && (
                <div className="detail-section">
                  <h4>Your Application Message</h4>
                  <div className="modal-message-box">
                    {selectedRequest.message}
                  </div>
                </div>
              )}

              {/* Proposed Details */}
              {selectedRequest.proposed_price && (
                <div className="detail-section">
                  <h4>Your Proposed Price</h4>
                  <p>{requestsService.formatPrice(selectedRequest.proposed_price)}</p>
                </div>
              )}

              {selectedRequest.proposed_duration && (
                <div className="detail-section">
                  <h4>Proposed Duration</h4>
                  <p>{selectedRequest.proposed_duration}</p>
                </div>
              )}

              {selectedRequest.availability_date && (
                <div className="detail-section">
                  <h4>Your Availability Date</h4>
                  <p>{new Date(selectedRequest.availability_date).toLocaleDateString()}</p>
                </div>
              )}

              {/* Provider Response */}
              {selectedRequest.response_message && (
                <div className="detail-section">
                  <h4>Provider's Response</h4>
                  <div className="modal-response-box">
                    {selectedRequest.response_message}
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div className="detail-section">
                <h4>Applied On</h4>
                <p>{new Date(selectedRequest.created_at).toLocaleString()}</p>
              </div>

              {selectedRequest.viewed_at && (
                <div className="detail-section">
                  <h4>Viewed On</h4>
                  <p>{new Date(selectedRequest.viewed_at).toLocaleString()}</p>
                </div>
              )}

              {selectedRequest.responded_at && (
                <div className="detail-section">
                  <h4>Responded On</h4>
                  <p>{new Date(selectedRequest.responded_at).toLocaleString()}</p>
                </div>
              )}

              {/* Withdraw Action */}
              {selectedRequest.status === 'pending' && (
                <div className="detail-section" style={{marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #e2e8f0'}}>
                  <button
                    className="btn-danger"
                    style={{width: '100%'}}
                    onClick={() => {
                      setShowDetailsModal(false);
                      handleWithdrawClick(selectedRequest.request_id);
                    }}
                  >
                    Withdraw Application
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Confirmation Modal */}
      {showWithdrawModal && (
        <div className="modal-overlay" onClick={handleWithdrawCancel}>
          <div className="withdraw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="withdraw-modal-header">
              <h3>Withdraw Application</h3>
            </div>
            <div className="withdraw-modal-body">
              <p>Are you sure you want to withdraw this job post application?</p>
              <p className="withdraw-warning">This action cannot be undone.</p>
            </div>
            <div className="withdraw-modal-actions">
              <button className="btn-cancel" onClick={handleWithdrawCancel}>
                Cancel
              </button>
              <button className="btn-confirm-withdraw" onClick={handleWithdrawConfirm}>
                Yes, Withdraw
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
