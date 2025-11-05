import React, { useEffect } from 'react';
import './FavoriteNotification.css';

/**
 * FavoriteNotification Component
 * Shows a popup notification when a job post is added/removed from favorites
 */
const FavoriteNotification = ({
  isVisible,
  message,
  type = 'success', // 'success' for added, 'info' for removed
  duration = 3000,
  onClose
}) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  if (!isVisible) return null;

  return (
    <div className={`favorite-notification ${type}`}>
      <div className="notification-content">
        <div className="notification-icon">
          {type === 'success' ? '❤️' : '💙'}
        </div>
        <div className="notification-message">
          {message}
        </div>
        <button
          className="notification-close"
          onClick={onClose}
          aria-label="Close notification"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default FavoriteNotification;