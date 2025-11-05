/**
 * UserTableRow Component - OOP Implementation
 * Represents a single user row in the admin table with encapsulated behavior
 */
import React, { Fragment } from 'react';
import BanModal from './BanModal';

class UserTableRow extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: false,
      showBanModal: false
    };
  }

  /**
   * Get user's display name with fallback logic
   * Prioritizes actual first, middle, last names from user_profiles
   * @returns {string} User's full name or email
   */
  getUserDisplayName() {
    const { user } = this.props;

    // Try to construct from individual name parts first
    const nameParts = [user.first_name, user.middle_name, user.last_name].filter(Boolean);
    if (nameParts.length > 0) {
      return nameParts.join(' ');
    }

    // Fall back to full_name or email
    return user.full_name || user.email || 'Unknown';
  }

  /**
   * Get individual name parts for display
   * @returns {Object} Object with first, middle, last names
   */
  getNameParts() {
    const { user } = this.props;
    return {
      first: user.first_name || '',
      middle: user.middle_name || '',
      last: user.last_name || ''
    };
  }

  /**
   * Get user's first initial for avatar
   * @returns {string} First character of user's name
   */
  getUserInitial() {
    return this.getUserDisplayName().charAt(0).toUpperCase();
  }

  /**
   * Format user role for display
   * @returns {string} Formatted role name
   */
  getFormattedRole() {
    const { user } = this.props;
    const roleMap = {
      'service_seeker': 'Seeker',
      'service_provider': 'Provider',
      'admin': 'Admin'
    };
    return roleMap[user.role] || user.role || 'Unknown';
  }

  /**
   * Get formatted status with proper capitalization
   * @returns {string} Capitalized status
   */
  getFormattedStatus() {
    const { user } = this.props;
    return user.status.charAt(0).toUpperCase() + user.status.slice(1);
  }

  /**
   * Format date for display
   * @param {string} dateString - ISO date string
   * @returns {string} Formatted date
   */
  formatDate(dateString) {
    return dateString ? new Date(dateString).toLocaleDateString() : 'Never';
  }

  /**
   * Get user's phone number with fallback
   * @returns {string} Phone number or fallback text
   */
  getPhoneNumber() {
    const { user } = this.props;
    return user.phone_number || user.phone || 'No phone';
  }


  /**
   * Handle action button clicks with loading state
   * @param {string} actionType - Type of action (view, suspend, ban, delete)
   * @param {Function} actionHandler - Handler function from parent
   */
  handleAction = async (actionType, actionHandler) => {
    this.setState({ isLoading: true });
    try {
      await actionHandler(this.props.user);
    } finally {
      this.setState({ isLoading: false });
    }
  }

  /**
   * Handle ban button click - show modal for duration and reason selection
   */
  handleBanClick = () => {
    this.setState({ showBanModal: true });
  }

  /**
   * Handle unban button click - remove ban and restore full access
   */
  handleUnbanClick = async () => {
    this.setState({ isLoading: true });
    try {
      await this.props.onUnban(this.props.user);
    } finally {
      this.setState({ isLoading: false });
    }
  }

  /**
   * Handle ban modal close
   */
  handleBanCancel = () => {
    this.setState({ showBanModal: false });
  }

  /**
   * Render action buttons - View, Ban, Delete approach
   * @returns {JSX.Element} Action buttons
   */
  renderActionButtons() {
    const { user, onView, onBan, onDelete } = this.props;
    const { isLoading } = this.state;

    return (
      <div className="user-actions">
        <button
          className="action-btn view-btn"
          onClick={() => this.handleAction('view', onView)}
          title="View User Details"
          disabled={isLoading}
        >
          👁️ View
        </button>

        {user.status !== 'banned' && (
          <button
            className="action-btn ban-btn"
            onClick={this.handleBanClick}
            title="Ban User - Set Time Restriction"
            disabled={isLoading}
          >
            🚫 Ban
          </button>
        )}

        {user.status === 'banned' && (
          <button
            className="action-btn unban-btn"
            onClick={this.handleUnbanClick}
            title="Remove Ban - Restore Access"
            disabled={isLoading}
          >
            🔓 Unban
          </button>
        )}

        <button
          className="action-btn delete-btn"
          onClick={() => this.handleAction('delete', onDelete)}
          title="Permanently Delete User"
          disabled={isLoading}
        >
          🗑️ Delete
        </button>
      </div>
    );
  }

  /**
   * Handle ban confirm with new modal
   */
  handleBanConfirm = async (user, banData) => {
    this.setState({ isLoading: true });
    try {
      await this.props.onBan(user, banData);
    } finally {
      this.setState({ isLoading: false, showBanModal: false });
    }
  }

  /**
   * Render ban information if user is banned
   * @returns {JSX.Element|null} Ban info or null
   */
  renderBanInfo() {
    const { user } = this.props;
    if (user.status === 'banned' && user.ban_until) {
      return (
        <div className="ban-info">
          Until: {this.formatDate(user.ban_until)}
        </div>
      );
    }
    return null;
  }

  /**
   * Render suspend information if user is suspended
   * @returns {JSX.Element|null} Suspend info or null
   */
  renderSuspendInfo() {
    const { user } = this.props;
    if (user.status === 'suspended') {
      return (
        <div className="suspend-info">
          <div className="suspend-reason">
            Status: Account temporarily suspended
          </div>
          {user.suspend_reason && (
            <div className="suspend-reason">
              Reason: {user.suspend_reason}
            </div>
          )}
          {user.suspended_at && (
            <div className="suspend-date">
              Since: {this.formatDate(user.suspended_at)}
            </div>
          )}
        </div>
      );
    }
    return null;
  }

  render() {
    const { user } = this.props;
    const rowClassName = `user-row ${user.role === 'service_seeker' ? 'seeker-row' : 'provider-row'} ${
      user.status === 'banned' ? 'banned-row' : ''
    } ${user.status === 'suspended' ? 'suspended-row' : ''}`;

    return (
      <Fragment>
        <tr key={user.user_id} className={rowClassName}>
        {/* User Details Column */}
        <td>
          <div className="user-details-cell">
            <div className="user-avatar">
              {this.getUserInitial()}
            </div>
            <div className="user-info">
              <div className="user-name">
                {this.getUserDisplayName()}
              </div>
              <div className="user-email">{user.email || 'No email'}</div>
            </div>
          </div>
        </td>

        {/* Phone Number Column */}
        <td style={{ textAlign: 'center' }}>
          <div className="phone-display">
            {this.getPhoneNumber()}
          </div>
        </td>

        {/* Role Column */}
        <td>
          <span className={`role-badge ${user.role}`}>
            {this.getFormattedRole()}
          </span>
        </td>

        {/* Status Column */}
        <td>
          <span className={`status-badge ${user.status}`}>
            {this.getFormattedStatus()}
          </span>
          {this.renderBanInfo()}
          {this.renderSuspendInfo()}
        </td>

        {/* Join Date Column */}
        <td>
          <span className="date-text">
            {this.formatDate(user.created_at)}
          </span>
        </td>

        {/* Last Login Column */}
        <td>
          <span className="date-text">
            {this.formatDate(user.last_login)}
          </span>
        </td>

        {/* Actions Column */}
        <td style={{ textAlign: 'center' }}>
          {this.renderActionButtons()}
        </td>
      </tr>
      {/* Ban Modal rendered as portal outside table structure */}
      <BanModal
        user={user}
        isOpen={this.state.showBanModal}
        onClose={this.handleBanCancel}
        onConfirm={this.handleBanConfirm}
        isLoading={this.state.isLoading}
      />
      </Fragment>
    );
  }
}

export default UserTableRow;