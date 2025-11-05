import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import './BanModal.css';

/**
 * BanModal Component - Clean implementation without conflicts
 * Handles user banning functionality with duration and reason selection
 */
const BanModal = ({ user, isOpen, onClose, onConfirm, isLoading }) => {
  const [selectedBanDuration, setSelectedBanDuration] = useState('');
  const [customBanDate, setCustomBanDate] = useState('');
  const [banReason, setBanReason] = useState('');
  const [customBanReason, setCustomBanReason] = useState('');

  // Don't render if not open
  if (!isOpen) return null;

  // Ban duration options
  const banDurations = [
    { value: '1day', label: '1 Day' },
    { value: '1week', label: '1 Week' },
    { value: '2weeks', label: '2 Weeks' },
    { value: '1month', label: '1 Month' },
    { value: 'custom', label: 'Custom Date' }
  ];

  // Common ban reasons
  const banReasons = [
    'Violating community guidelines',
    'Inappropriate behavior towards other users',
    'Spam or promotional content',
    'Harassment or bullying',
    'Fake or misleading profile information',
    'Multiple account violations',
    'Unprofessional conduct',
    'Terms of service violation',
    'Repeated violations after warnings',
    'Other (specify reason)'
  ];

  // Handle confirm ban
  const handleConfirm = async () => {
    if (!selectedBanDuration) {
      alert('Please select a ban duration');
      return;
    }

    if (!banReason) {
      alert('Please provide a reason for the ban');
      return;
    }

    if (banReason === 'Other (specify reason)' && !customBanReason.trim()) {
      alert('Please enter a custom reason for the ban');
      return;
    }

    if (selectedBanDuration === 'custom' && !customBanDate) {
      alert('Please select a custom ban end date');
      return;
    }

    const finalReason = banReason === 'Other (specify reason)' ? customBanReason : banReason;
    const banData = {
      duration: selectedBanDuration,
      customDate: customBanDate,
      reason: finalReason
    };

    await onConfirm(user, banData);
    handleClose();
  };

  // Handle close and reset
  const handleClose = () => {
    setSelectedBanDuration('');
    setCustomBanDate('');
    setBanReason('');
    setCustomBanReason('');
    onClose();
  };

  return createPortal(
    <div className="new-ban-modal-overlay" onClick={handleClose}>
      <div
        className={`new-ban-modal ${user.role}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="new-ban-modal-header">
          <h3>Ban User: {user.full_name || user.username}</h3>
          <button
            className="new-ban-modal-close"
            onClick={handleClose}
            disabled={isLoading}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="new-ban-modal-body">
          {/* Ban Duration */}
          <div className="new-form-group">
            <label>Ban Duration:</label>
            <select
              value={selectedBanDuration}
              onChange={(e) => setSelectedBanDuration(e.target.value)}
              className="new-ban-select"
              disabled={isLoading}
            >
              <option value="">-- Select duration --</option>
              {banDurations.map((duration) => (
                <option key={duration.value} value={duration.value}>
                  {duration.label}
                </option>
              ))}
            </select>
          </div>

          {/* Custom Date Input */}
          {selectedBanDuration === 'custom' && (
            <div className="new-form-group">
              <label>Custom Ban End Date:</label>
              <input
                type="datetime-local"
                value={customBanDate}
                onChange={(e) => setCustomBanDate(e.target.value)}
                className="new-ban-input"
                disabled={isLoading}
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
          )}

          {/* Ban Reason */}
          <div className="new-form-group">
            <label>Ban Reason:</label>
            <select
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              className="new-ban-select"
              disabled={isLoading}
            >
              <option value="">-- Select a reason --</option>
              {banReasons.map((reason, index) => (
                <option key={index} value={reason}>{reason}</option>
              ))}
            </select>
          </div>

          {/* Custom Reason Input */}
          {banReason === 'Other (specify reason)' && (
            <div className="new-form-group">
              <input
                type="text"
                placeholder="Enter custom reason..."
                className="new-ban-input"
                value={customBanReason}
                onChange={(e) => setCustomBanReason(e.target.value)}
                disabled={isLoading}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="new-ban-modal-footer">
          <button
            className="new-ban-btn new-cancel-btn"
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            className="new-ban-btn new-confirm-btn"
            onClick={handleConfirm}
            disabled={
              isLoading ||
              !selectedBanDuration ||
              !banReason ||
              (banReason === 'Other (specify reason)' && !customBanReason.trim())
            }
          >
            {isLoading ? 'Banning User...' : 'Ban User'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default BanModal;