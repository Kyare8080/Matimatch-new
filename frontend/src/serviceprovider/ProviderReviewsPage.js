import React from 'react';

const ReviewsPage = ({ dashboardData }) => {
  return (
    <div className="reviews-content">
      <h1 className="sp-page-title">Reviews & Ratings</h1>

      <div className="reviews-summary">
        <div className="rating-overview">
          <div className="overall-rating">
            <span className="rating-value">{dashboardData.rating}</span>
            <div className="rating-stars">⭐⭐⭐⭐⭐</div>
            <p>Based on {dashboardData.reviews.length} reviews</p>
          </div>
        </div>
      </div>

      <div className="reviews-list">
        {dashboardData.reviews.map((review) => (
          <div key={review.id} className="review-card">
            <div className="review-header">
              <div className="reviewer-info">
                <h4>{review.client}</h4>
                <span className="review-service">{review.service}</span>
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
              <button className="btn-sm-outline">Reply</button>
              <button className="btn-sm-outline">Flag</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReviewsPage;