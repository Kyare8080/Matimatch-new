import React from 'react';

const AppointmentsPage = ({ dashboardData, providerService }) => {
  const handleAppointmentAction = async (appointmentId, action) => {
    try {
      await providerService.handleAppointmentAction(appointmentId, action);
      console.log(`Appointment ${action} completed for ${appointmentId}`);
    } catch (error) {
      console.error(`Error performing appointment ${action}:`, error);
    }
  };

  return (
    <div className="appointments-content">
      <h1 className="sp-page-title">Appointments</h1>

      <div className="appointments-stats">
        <div className="appointment-stat">
          <span className="stat-number">12</span>
          <span className="stat-label">This Week</span>
        </div>
        <div className="appointment-stat">
          <span className="stat-number">5</span>
          <span className="stat-label">Today</span>
        </div>
        <div className="appointment-stat">
          <span className="stat-number">3</span>
          <span className="stat-label">Pending</span>
        </div>
      </div>

      <div className="appointments-list">
        {dashboardData.appointments.map((appointment) => (
          <div key={appointment.id} className="appointment-card">
            <div className="appointment-header">
              <h3>{appointment.client}</h3>
              <span className={`status-badge ${appointment.status.toLowerCase()}`}>
                {appointment.status}
              </span>
            </div>
            <div className="appointment-details">
              <p><strong>Service:</strong> {appointment.service}</p>
              <p><strong>Date:</strong> {appointment.date}</p>
              <p><strong>Time:</strong> {appointment.time}</p>
              <p><strong>Price:</strong> ${appointment.price}</p>
            </div>
            <div className="appointment-actions">
              <button className="btn-sm" onClick={() => handleAppointmentAction(appointment.id, 'accept')}>
                Accept
              </button>
              <button className="btn-sm-outline" onClick={() => handleAppointmentAction(appointment.id, 'reschedule')}>
                Reschedule
              </button>
              <button className="btn-sm-outline" onClick={() => handleAppointmentAction(appointment.id, 'cancel')}>
                Cancel
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AppointmentsPage;