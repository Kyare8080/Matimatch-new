import React from 'react';

const RequestsPage = ({ dashboardData, dashboardService }) => {
  const handleRequestAction = async (requestId, action) => {
    try {
      await dashboardService.handleRequestAction(requestId, action);
      console.log(`Request ${action} completed for ${requestId}`);
    } catch (error) {
      console.error(`Error performing request ${action}:`, error);
    }
  };

  return (
    <div className="requests-content">
      <h1 className="ss-page-title">My Requests</h1>

      <div className="section-header">
        <button className="btn-primary">Post New Request</button>
      </div>

      <div className="requests-list">
        {dashboardData.requests.map((request) => (
          <div key={request.id} className="request-card">
            <div className="request-header">
              <h3>{request.title}</h3>
              <span className={`status-badge ${request.status.toLowerCase()}`}>
                {request.status}
              </span>
            </div>
            <div className="request-details">
              <p>{request.description}</p>
              <p><strong>Budget:</strong> {request.budget}</p>
              <p><strong>Responses:</strong> {request.responses} providers interested</p>
            </div>
            <div className="request-actions">
              <button className="btn-sm" onClick={() => handleRequestAction(request.id, 'view')}>
                View Responses
              </button>
              <button className="btn-sm-outline" onClick={() => handleRequestAction(request.id, 'edit')}>
                Edit
              </button>
              <button className="btn-sm-outline" onClick={() => handleRequestAction(request.id, 'delete')}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RequestsPage;