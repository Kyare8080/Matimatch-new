import React from 'react';

const BookingsPage = ({ dashboardData, dashboardService }) => {
  const handleBookingAction = async (bookingId, action) => {
    try {
      await dashboardService.handleBookingAction(bookingId, action);
      console.log(`Booking ${action} completed for ${bookingId}`);
    } catch (error) {
      console.error(`Error performing booking ${action}:`, error);
    }
  };

  return (
    <div className="bookings-content">
      <h1 className="ss-page-title">My Bookings</h1>

      <div className="bookings-stats">
        <div className="booking-stat">
          <span className="stat-number">{dashboardData.bookings.length}</span>
          <span className="stat-label">Total Bookings</span>
        </div>
        <div className="booking-stat">
          <span className="stat-number">{dashboardData.bookings.filter(b => b.status === 'Confirmed').length}</span>
          <span className="stat-label">Upcoming</span>
        </div>
        <div className="booking-stat">
          <span className="stat-number">{dashboardData.bookings.filter(b => b.status === 'Completed').length}</span>
          <span className="stat-label">Completed</span>
        </div>
        <div className="booking-stat">
          <span className="stat-number">{dashboardData.bookings.filter(b => b.status === 'Pending').length}</span>
          <span className="stat-label">Pending</span>
        </div>
      </div>

      <div className="bookings-list">
        {dashboardData.bookings.map((booking) => (
          <div key={booking.id} className="booking-card">
            <div className="booking-header">
              <h3>{booking.service_title}</h3>
              <span className={`status-badge ${booking.status.toLowerCase()}`}>
                {booking.status}
              </span>
            </div>
            <div className="booking-details">
              <p><strong>Provider:</strong> {booking.provider_name}</p>
              <p><strong>Date:</strong> {booking.date}</p>
              <p><strong>Time:</strong> {booking.time}</p>
              <p><strong>Price:</strong> ${booking.price}</p>
            </div>
            <div className="booking-actions">
              <button className="btn-sm" onClick={() => handleBookingAction(booking.id, 'view')}>
                View Details
              </button>
              {booking.status === 'Pending' && (
                <button className="btn-sm-outline" onClick={() => handleBookingAction(booking.id, 'cancel')}>
                  Cancel
                </button>
              )}
              {booking.status === 'Completed' && (
                <button className="btn-sm-outline" onClick={() => handleBookingAction(booking.id, 'review')}>
                  Write Review
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BookingsPage;