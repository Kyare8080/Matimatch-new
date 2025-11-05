import React from 'react';

const ReviewsPage = ({ dashboardData }) => {
  return (
    <div className="reviews-content">
      <h1 className="ss-page-title">My Reviews</h1>

      <div className="reviews-list">
        {dashboardData.reviews.map((review) => (
          <div key={review.id} className="review-card">
            <div className="review-header">
              <div className="service-info">
                <h4>{review.service}</h4>
                <span className="provider-name">{review.provider}</span>
              </div>
              <div className="review-rating">
                {'⭐'.repeat(review.rating)}
                <span className="review-date">{review.date}</span>
              </div>
            </div>
            <div className="review-comment">
              <p>{review.comment}</p>
            </div>
            <div className="review-actions">
              <button className="btn-sm-outline">Edit Review</button>
              <button className="btn-sm-outline">Delete Review</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReviewsPage;