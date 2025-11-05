import React, { useState } from 'react';

const VerificationManagement = ({ dashboardData, adminService }) => {
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const handleVerificationAction = async (requestId, action, reason = '') => {
    try {
      await adminService.processVerificationRequest(requestId, action, reason);
      console.log(`Verification ${action} completed for ${requestId}`);
      // Refresh the list
    } catch (error) {
      console.error(`Error processing verification ${action}:`, error);
    }
  };

  const openRequestDetails = (request) => {
    setSelectedRequest(request);
    setShowDetails(true);
  };

  return (
    <div className="verification-management">
      <div className="page-header">
        <h1>Verification Management</h1>
        <p>Review and process identity verification requests</p>
      </div>

      {/* Verification Statistics */}
      <div className="verification-stats">
        <div className="stat-item urgent">
          <span className="stat-number">{dashboardData.verificationRequests.length}</span>
          <span className="stat-label">Pending Requests</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">156</span>
          <span className="stat-label">Approved This Month</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">12</span>
          <span className="stat-label">Rejected This Month</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">2.3</span>
          <span className="stat-label">Avg Processing Days</span>
        </div>
      </div>

      {/* Verification Requests Table */}
      <div className="verification-requests">
        <h3>Pending Verification Requests</h3>
        <div className="requests-table-container">
          <table className="requests-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Type</th>
                <th>Submitted Date</th>
                <th>Documents</th>
                <th>Priority</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dashboardData.verificationRequests.map((request) => (
                <tr key={request.id}>
                  <td>
                    <div className="user-info">
                      <div className="user-avatar">
                        {request.userName.charAt(0).toUpperCase()}
                      </div>
                      <div className="user-details">
                        <div className="user-name">{request.userName}</div>
                        <div className="request-id">ID: #{request.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`user-type-badge ${request.userType}`}>
                      {request.userType === 'service_provider' ? 'Provider' : 'Seeker'}
                    </span>
                  </td>
                  <td>{new Date(request.submittedDate).toLocaleDateString()}</td>
                  <td>
                    <span className="documents-count">
                      {request.documentsCount} documents
                    </span>
                  </td>
                  <td>
                    <span className="priority-badge normal">Normal</span>
                  </td>
                  <td>
                    <div className="request-actions">
                      <button
                        className="btn-sm primary"
                        onClick={() => openRequestDetails(request)}
                      >
                        Review
                      </button>
                      <button
                        className="btn-sm success"
                        onClick={() => handleVerificationAction(request.id, 'approve')}
                      >
                        Approve
                      </button>
                      <button
                        className="btn-sm danger"
                        onClick={() => handleVerificationAction(request.id, 'reject')}
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification Guidelines */}
      <div className="verification-guidelines">
        <h3>Verification Guidelines</h3>
        <div className="guidelines-grid">
          <div className="guideline-item">
            <div className="guideline-icon">📄</div>
            <div className="guideline-content">
              <h4>Required Documents</h4>
              <ul>
                <li>Government-issued ID (clear, legible)</li>
                <li>Proof of address (utility bill, bank statement)</li>
                <li>Professional credentials (for service providers)</li>
              </ul>
            </div>
          </div>
          <div className="guideline-item">
            <div className="guideline-icon">✅</div>
            <div className="guideline-content">
              <h4>Approval Criteria</h4>
              <ul>
                <li>All documents are clear and valid</li>
                <li>Information matches across documents</li>
                <li>No signs of tampering or forgery</li>
              </ul>
            </div>
          </div>
          <div className="guideline-item">
            <div className="guideline-icon">❌</div>
            <div className="guideline-content">
              <h4>Rejection Reasons</h4>
              <ul>
                <li>Blurry or unreadable documents</li>
                <li>Information mismatch</li>
                <li>Suspicious or fraudulent documents</li>
              </ul>
            </div>
          </div>
          <div className="guideline-item">
            <div className="guideline-icon">⏱️</div>
            <div className="guideline-content">
              <h4>Processing Time</h4>
              <ul>
                <li>Standard: 24-48 hours</li>
                <li>Complex cases: 3-5 business days</li>
                <li>Priority cases: Same day</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Verification Details Modal */}
      {showDetails && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowDetails(false)}>
          <div className="verification-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Verification Request - {selectedRequest.userName}</h3>
              <button className="modal-close" onClick={() => setShowDetails(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="verification-details">
                <div className="detail-section">
                  <h4>User Information</h4>
                  <p><strong>Name:</strong> {selectedRequest.userName}</p>
                  <p><strong>Type:</strong> {selectedRequest.userType}</p>
                  <p><strong>Submitted:</strong> {selectedRequest.submittedDate}</p>
                </div>
                <div className="detail-section">
                  <h4>Documents Submitted</h4>
                  <div className="documents-list">
                    <div className="document-item">
                      <span className="doc-icon">📄</span>
                      <span>Government ID</span>
                      <button className="btn-sm">View</button>
                    </div>
                    <div className="document-item">
                      <span className="doc-icon">🏠</span>
                      <span>Proof of Address</span>
                      <button className="btn-sm">View</button>
                    </div>
                    {selectedRequest.userType === 'service_provider' && (
                      <div className="document-item">
                        <span className="doc-icon">🎓</span>
                        <span>Professional Certificate</span>
                        <button className="btn-sm">View</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn-primary success"
                onClick={() => {
                  handleVerificationAction(selectedRequest.id, 'approve');
                  setShowDetails(false);
                }}
              >
                Approve Request
              </button>
              <button
                className="btn-primary danger"
                onClick={() => {
                  handleVerificationAction(selectedRequest.id, 'reject');
                  setShowDetails(false);
                }}
              >
                Reject Request
              </button>
              <button className="btn-outline" onClick={() => setShowDetails(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerificationManagement;