import { useState } from 'react';
import './LogoutConfirmation.css';

export default function LogoutConfirmation({ isOpen, onConfirm, onCancel, userType = 'user' }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirm = async () => {
    setIsLoggingOut(true);
    
    // Show logout animation for 2 seconds
    setTimeout(() => {
      onConfirm();
    }, 2000);
  };

  if (!isOpen) return null;

  return (
    <div className={`logout-overlay ${isOpen ? 'show' : ''}`}>
      <div className={`logout-modal ${isOpen ? 'show' : ''}`}>
        {!isLoggingOut ? (
          <>
            <div className="logout-icon">
              <div className="logout-icon-circle">
                <span>⚠️</span>
              </div>
            </div>
            
            <div className="logout-content">
              <h2>Confirm Logout</h2>
              <p>Are you sure you want to log out?</p>
              <p className="logout-subtitle">You will need to sign in again to access your account.</p>
            </div>
            
            <div className="logout-actions">
              <button 
                className="logout-btn logout-btn-cancel" 
                onClick={onCancel}
                disabled={isLoggingOut}
              >
                Cancel
              </button>
              <button 
                className="logout-btn logout-btn-confirm" 
                onClick={handleConfirm}
                disabled={isLoggingOut}
              >
                Yes, Logout
              </button>
            </div>
          </>
        ) : (
          <div className="logout-animation">
            <div className="logout-spinner">
              <div className="spinner-ring"></div>
              <div className="spinner-ring"></div>
              <div className="spinner-ring"></div>
            </div>
            <h2>Logging out...</h2>
            <p>Thank you for using MatiMatch!</p>
            <div className="logout-progress">
              <div className="logout-progress-bar"></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}