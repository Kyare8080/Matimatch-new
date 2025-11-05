import React, { useState, useEffect } from 'react';
import './AdminVerificationManager.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const AdminVerificationManager = () => {
  const [verifications, setVerifications] = useState([]);
  const [filteredVerifications, setFilteredVerifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVerification, setSelectedVerification] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterUserType, setFilterUserType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [bulkAction, setBulkAction] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);

  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  const authenticatedFetch = async (url, options = {}) => {
    const token = getToken();
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });
  };

  useEffect(() => {
    loadVerifications();
  }, []);

  useEffect(() => {
    filterVerifications();
  }, [verifications, filterStatus, filterUserType, searchTerm]);

  const loadVerifications = async () => {
    try {
      setIsLoading(true);
      const response = await authenticatedFetch(`${API_BASE_URL}/admin/verifications`);
      
      if (response.ok) {
        const data = await response.json();
        setVerifications(data.verifications || []);
      } else {
        // Mock data for development
        const mockVerifications = [
          {
            verification_id: 1,
            user_id: 101,
            full_name: "John Doe",
            email: "john.doe@email.com",
            user_type: "service_provider",
            id_type: "National_ID",
            id_number: "1234567890123",
            id_image_path: "/uploads/ids/john_id.jpg",
            selfie_image_path: "/uploads/selfies/john_selfie.jpg",
            ocr_extracted_text: "REPUBLIC OF THE PHILIPPINES\nNATIONAL ID\nJOHN DOE\n1234567890123",
            face_match_score: 0.92,
            verification_status: "pending",
            created_at: "2024-01-15T10:30:00Z",
            verification_date: null,
            verified_by: null
          },
          {
            verification_id: 2,
            user_id: 102,
            full_name: "Jane Smith",
            email: "jane.smith@email.com",
            user_type: "service_seeker",
            id_type: "Driver_License",
            id_number: "DL9876543210",
            id_image_path: "/uploads/ids/jane_id.jpg",
            selfie_image_path: "/uploads/selfies/jane_selfie.jpg",
            ocr_extracted_text: "DRIVER'S LICENSE\nJANE SMITH\nDL9876543210",
            face_match_score: 0.88,
            verification_status: "verified",
            created_at: "2024-01-14T14:20:00Z",
            verification_date: "2024-01-14T16:45:00Z",
            verified_by: 1
          },
          {
            verification_id: 3,
            user_id: 103,
            full_name: "Bob Johnson",
            email: "bob.johnson@email.com",
            user_type: "service_provider",
            id_type: "PRC",
            id_number: "PRC123456789",
            id_image_path: "/uploads/ids/bob_id.jpg",
            selfie_image_path: "/uploads/selfies/bob_selfie.jpg",
            ocr_extracted_text: "PROFESSIONAL REGULATION COMMISSION\nBOB JOHNSON\nPRC123456789",
            face_match_score: 0.65,
            verification_status: "rejected",
            created_at: "2024-01-13T09:15:00Z",
            verification_date: "2024-01-13T11:30:00Z",
            verified_by: 1,
            rejection_reason: "Face match score too low, document image unclear"
          }
        ];
        setVerifications(mockVerifications);
      }
    } catch (error) {
      console.error('Error loading verifications:', error);
      setError('Failed to load verification data');
    } finally {
      setIsLoading(false);
    }
  };

  const filterVerifications = () => {
    let filtered = [...verifications];

    if (filterStatus !== 'all') {
      filtered = filtered.filter(v => v.verification_status === filterStatus);
    }

    if (filterUserType !== 'all') {
      filtered = filtered.filter(v => v.user_type === filterUserType);
    }

    if (searchTerm) {
      filtered = filtered.filter(v => 
        v.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.id_number.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredVerifications(filtered);
  };

  const handleVerificationAction = async (verificationId, action, reason = '') => {
    try {
      const response = await authenticatedFetch(`${API_BASE_URL}/admin/verifications/${verificationId}`, {
        method: 'PUT',
        body: JSON.stringify({
          action,
          reason
        })
      });

      if (response.ok) {
        // Update local state
        setVerifications(prev => prev.map(v => 
          v.verification_id === verificationId 
            ? { 
                ...v, 
                verification_status: action,
                verification_date: new Date().toISOString(),
                verified_by: 1, // Current admin user ID
                rejection_reason: action === 'rejected' ? reason : null
              }
            : v
        ));
        setShowDetailModal(false);
        setSelectedVerification(null);
      } else {
        throw new Error('Failed to update verification status');
      }
    } catch (error) {
      console.error('Error updating verification:', error);
      setError('Failed to update verification status');
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction || selectedItems.length === 0) return;

    try {
      const promises = selectedItems.map(id => 
        handleVerificationAction(id, bulkAction)
      );
      
      await Promise.all(promises);
      setSelectedItems([]);
      setBulkAction('');
    } catch (error) {
      console.error('Bulk action error:', error);
      setError('Failed to perform bulk action');
    }
  };

  const toggleSelectItem = (id) => {
    setSelectedItems(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  const selectAllItems = () => {
    setSelectedItems(
      selectedItems.length === filteredVerifications.length 
        ? []
        : filteredVerifications.map(v => v.verification_id)
    );
  };

  const openDetailModal = (verification) => {
    setSelectedVerification(verification);
    setShowDetailModal(true);
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'verified': return 'status-verified';
      case 'pending': return 'status-pending';
      case 'rejected': return 'status-rejected';
      default: return '';
    }
  };

  const getMatchScoreClass = (score) => {
    if (score >= 0.9) return 'score-excellent';
    if (score >= 0.8) return 'score-good';
    if (score >= 0.7) return 'score-fair';
    return 'score-poor';
  };

  if (isLoading) {
    return (
      <div className="admin-verification-container">
        <div className="loading-spinner">Loading verifications...</div>
      </div>
    );
  }

  return (
    <div className="admin-verification-container">
      <div className="verification-header">
        <h2>Verification Management</h2>
        <div className="verification-stats">
          <div className="stat-item">
            <span className="stat-number">{verifications.filter(v => v.verification_status === 'pending').length}</span>
            <span className="stat-label">Pending</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{verifications.filter(v => v.verification_status === 'verified').length}</span>
            <span className="stat-label">Verified</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{verifications.filter(v => v.verification_status === 'rejected').length}</span>
            <span className="stat-label">Rejected</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="verification-filters">
        <div className="filter-row">
          <input
            type="text"
            placeholder="Search by name, email, or ID number..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            className="filter-select"
            value={filterUserType}
            onChange={(e) => setFilterUserType(e.target.value)}
          >
            <option value="all">All User Types</option>
            <option value="service_provider">Service Providers</option>
            <option value="service_seeker">Service Seekers</option>
          </select>
        </div>

        {selectedItems.length > 0 && (
          <div className="bulk-actions">
            <span>{selectedItems.length} items selected</span>
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
            >
              <option value="">Bulk Actions</option>
              <option value="verified">Approve All</option>
              <option value="rejected">Reject All</option>
            </select>
            <button className="btn-primary" onClick={handleBulkAction}>
              Apply
            </button>
          </div>
        )}
      </div>

      <div className="verification-table">
        <div className="table-header">
          <div className="header-cell">
            <input
              type="checkbox"
              checked={selectedItems.length === filteredVerifications.length && filteredVerifications.length > 0}
              onChange={selectAllItems}
            />
          </div>
          <div className="header-cell">User</div>
          <div className="header-cell">Type</div>
          <div className="header-cell">ID Type</div>
          <div className="header-cell">Face Match</div>
          <div className="header-cell">Status</div>
          <div className="header-cell">Submitted</div>
          <div className="header-cell">Actions</div>
        </div>

        <div className="table-body">
          {filteredVerifications.length > 0 ? (
            filteredVerifications.map((verification) => (
              <div key={verification.verification_id} className="table-row">
                <div className="table-cell">
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(verification.verification_id)}
                    onChange={() => toggleSelectItem(verification.verification_id)}
                  />
                </div>
                <div className="table-cell">
                  <div className="user-info">
                    <div className="user-name">{verification.full_name}</div>
                    <div className="user-email">{verification.email}</div>
                  </div>
                </div>
                <div className="table-cell">
                  <span className={`user-type ${verification.user_type}`}>
                    {verification.user_type === 'service_provider' ? 'Provider' : 'Seeker'}
                  </span>
                </div>
                <div className="table-cell">
                  {verification.id_type.replace('_', ' ')}
                </div>
                <div className="table-cell">
                  <span className={`match-score ${getMatchScoreClass(verification.face_match_score)}`}>
                    {(verification.face_match_score * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="table-cell">
                  <span className={`status-badge ${getStatusBadgeClass(verification.verification_status)}`}>
                    {verification.verification_status}
                  </span>
                </div>
                <div className="table-cell">
                  {new Date(verification.created_at).toLocaleDateString()}
                </div>
                <div className="table-cell">
                  <button
                    className="btn-sm"
                    onClick={() => openDetailModal(verification)}
                  >
                    Review
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No verifications found</h3>
              <p>No verification requests match your current filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedVerification && (
        <VerificationDetailModal
          verification={selectedVerification}
          onClose={() => setShowDetailModal(false)}
          onAction={handleVerificationAction}
        />
      )}
    </div>
  );
};

const VerificationDetailModal = ({ verification, onClose, onAction }) => {
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const handleApprove = () => {
    onAction(verification.verification_id, 'verified');
  };

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    onAction(verification.verification_id, 'rejected', rejectionReason);
  };

  return (
    <div className="modal-overlay">
      <div className="verification-detail-modal">
        <div className="modal-header">
          <h3>Verification Review - {verification.full_name}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="modal-content">
          <div className="verification-info">
            <div className="info-section">
              <h4>User Information</h4>
              <div className="info-grid">
                <div className="info-item">
                  <label>Name:</label>
                  <span>{verification.full_name}</span>
                </div>
                <div className="info-item">
                  <label>Email:</label>
                  <span>{verification.email}</span>
                </div>
                <div className="info-item">
                  <label>User Type:</label>
                  <span>{verification.user_type === 'service_provider' ? 'Service Provider' : 'Service Seeker'}</span>
                </div>
                <div className="info-item">
                  <label>ID Type:</label>
                  <span>{verification.id_type.replace('_', ' ')}</span>
                </div>
                <div className="info-item">
                  <label>ID Number:</label>
                  <span>{verification.id_number}</span>
                </div>
                <div className="info-item">
                  <label>Face Match Score:</label>
                  <span className={`match-score ${verification.face_match_score >= 0.8 ? 'score-good' : 'score-poor'}`}>
                    {(verification.face_match_score * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="documents-section">
              <h4>Submitted Documents</h4>
              <div className="document-images">
                <div className="document-item">
                  <h5>ID Document</h5>
                  <img src={`${API_BASE_URL}${verification.id_image_path}`} alt="ID Document" />
                </div>
                <div className="document-item">
                  <h5>Selfie Photo</h5>
                  <img src={`${API_BASE_URL}${verification.selfie_image_path}`} alt="Selfie" />
                </div>
              </div>
            </div>

            {verification.ocr_extracted_text && (
              <div className="ocr-section">
                <h4>Extracted Text (OCR)</h4>
                <pre className="ocr-text">{verification.ocr_extracted_text}</pre>
              </div>
            )}

            {verification.rejection_reason && (
              <div className="rejection-section">
                <h4>Rejection Reason</h4>
                <p>{verification.rejection_reason}</p>
              </div>
            )}
          </div>
        </div>

        <div className="modal-actions">
          {verification.verification_status === 'pending' && (
            <>
              {!showRejectForm ? (
                <>
                  <button className="btn-success" onClick={handleApprove}>
                    ✅ Approve Verification
                  </button>
                  <button className="btn-danger" onClick={() => setShowRejectForm(true)}>
                    ❌ Reject Verification
                  </button>
                </>
              ) : (
                <div className="reject-form">
                  <textarea
                    placeholder="Provide reason for rejection..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="rejection-textarea"
                  />
                  <div className="reject-actions">
                    <button className="btn-danger" onClick={handleReject}>
                      Confirm Rejection
                    </button>
                    <button className="btn-secondary" onClick={() => setShowRejectForm(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminVerificationManager;