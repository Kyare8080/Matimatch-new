// Import CSS for proper OOP styling
import './BanMonitorModal.css';

/**
 * BanMonitorService - Service to monitor user ban status and force logout
 * This service runs periodically to check if the current user has been banned
 * and automatically logs them out if they are banned while still logged in.
 */
class BanMonitorService {
  constructor() {
    this.monitorInterval = null;
    this.checkInterval = 30000; // Check every 30 seconds
    this.apiBaseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    this.onForcedLogout = null; // Callback for when user is forcefully logged out
  }

  /**
   * Start monitoring the current user's ban status
   * @param {Function} logoutCallback - Function to call when user needs to be logged out
   * @param {Object} currentUser - Current authenticated user object
   */
  startMonitoring(logoutCallback, currentUser) {
    if (!logoutCallback || !currentUser) {
      console.warn('BanMonitorService: Missing required parameters for monitoring');
      return;
    }

    this.onForcedLogout = logoutCallback;
    this.currentUser = currentUser;

    // Clear any existing interval
    this.stopMonitoring();

    console.log('🔍 BanMonitorService: Starting ban status monitoring for user:', currentUser.user_id);
    console.log('📋 Current user data:', currentUser);
    console.log('🔗 API base URL:', this.apiBaseUrl);
    console.log('⏱️ Check interval:', this.checkInterval, 'ms');

    // Start periodic checking
    this.monitorInterval = setInterval(() => {
      this.checkUserBanStatus();
    }, this.checkInterval);

    // Perform initial check
    this.checkUserBanStatus();

    // Add global test functions for debugging
    window.testBanCheck = () => {
      console.log('🧪 Manual ban check triggered');
      this.checkUserBanStatus();
    };

    window.testBanModal = (reason = 'Testing ban notification system - inappropriate behavior', banUntil = null) => {
      console.log('🧪 Manual ban modal test triggered with OOP CSS');
      // Test with a temporary ban date
      const testBanUntil = banUntil || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      this.showBanModal(reason, testBanUntil);
    };

    console.log('🧪 Debug: Use window.testBanCheck() to manually trigger ban check');
    console.log('🧪 Debug: Use window.testBanModal() to test ban modal popup');

    // Add test function to simulate a banned user
    window.testForceBan = () => {
      console.log('🧪 Simulating banned user response');
      const mockBannedResponse = {
        is_active: false,
        is_banned: true,
        ban_until: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
        ban_reason: 'Testing ban notification system - inappropriate behavior'
      };
      this.handleBanStatusResponse(mockBannedResponse);
    };

    console.log('🧪 Debug: Use window.testForceBan() to simulate a banned user');
  }

  /**
   * Stop monitoring ban status
   */
  stopMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
      console.log('🛑 BanMonitorService: Stopped ban status monitoring');
    }
  }

  /**
   * Check if the current user has been banned
   */
  async checkUserBanStatus() {
    try {
      if (!this.currentUser || !this.currentUser.user_id) {
        console.warn('BanMonitorService: No current user or user_id for ban status check');
        return;
      }

      const token = this.getToken();
      if (!token) {
        console.warn('BanMonitorService: No token available for ban status check');
        return;
      }

      console.log(`🔍 BanMonitorService: Checking ban status for user ${this.currentUser.user_id}`);

      // Make API call to check user status
      const response = await fetch(`${this.apiBaseUrl}/admin/users/${this.currentUser.user_id}/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log(`📡 BanMonitorService: API response status: ${response.status}`);

      if (response.ok) {
        const statusData = await response.json();
        console.log('📊 BanMonitorService: Received status data:', statusData);
        await this.handleBanStatusResponse(statusData);
      } else if (response.status === 401) {
        // Token is invalid, user should be logged out anyway
        console.log('🚫 BanMonitorService: Invalid token detected, forcing logout');
        this.forceLogout('Session expired');
      } else {
        const errorText = await response.text();
        console.error(`❌ BanMonitorService: API error ${response.status}:`, errorText);
      }
    } catch (error) {
      console.error('❌ BanMonitorService: Error checking ban status:', error);
      // Don't force logout on network errors, only on confirmed ban status
    }
  }

  /**
   * Handle the ban status response from the API
   * @param {Object} statusData - Response data containing user status
   */
  async handleBanStatusResponse(statusData) {
    const { is_active, ban_until, ban_reason, is_banned } = statusData;

    console.log('🔍 BanMonitorService: Processing ban status:', {
      is_active,
      is_banned,
      ban_until,
      ban_reason,
      ban_until_parsed: ban_until ? new Date(ban_until) : null,
      current_time: new Date()
    });

    // Check if user is currently banned
    const isBanned = !is_active || is_banned || (ban_until && new Date(ban_until) > new Date());

    console.log(`📊 BanMonitorService: Ban check result - isBanned: ${isBanned}`);

    if (isBanned) {
      console.log('🚫 BanMonitorService: User is banned, forcing logout');
      console.log('📋 Ban details:', { is_active, ban_until, ban_reason });

      // Stop monitoring immediately when ban is detected
      this.stopMonitoring();

      // Show ban notification modal
      this.showBanModal(ban_reason, ban_until);
    } else {
      console.log('✅ BanMonitorService: User is not banned, continuing monitoring');
    }
  }

  /**
   * Force logout the current user
   * @param {string} reason - Reason for the forced logout
   */
  forceLogout(reason) {
    console.log('⚠️ BanMonitorService: Forcing user logout -', reason);

    // Stop monitoring
    this.stopMonitoring();

    // Show notification to user
    this.showBanNotification(reason);

    // Call the logout callback after a short delay to let user read the message
    setTimeout(() => {
      if (this.onForcedLogout) {
        this.onForcedLogout();
      }
    }, 3000);
  }

  /**
   * Show ban notification modal with OK button - OOP CSS Implementation
   * @param {string} banReason - Reason for the ban
   * @param {string} banUntil - Date when ban will be lifted
   */
  showBanModal(banReason, banUntil) {
    console.log('🎨 Creating ban modal with OOP CSS classes');

    // Create overlay with proper CSS class
    const overlay = document.createElement('div');
    overlay.className = 'ban-monitor-overlay';

    // Create modal with proper CSS class
    const modal = document.createElement('div');
    modal.className = 'ban-monitor-modal';

    // Create ban icon
    const icon = document.createElement('div');
    icon.className = 'ban-monitor-icon';
    icon.textContent = '🚫';

    // Create title
    const title = document.createElement('h2');
    title.className = 'ban-monitor-title';
    title.textContent = 'Account Suspended';

    // Create reason section
    const reasonSection = document.createElement('div');
    reasonSection.className = 'ban-monitor-reason-section';

    const reasonTitle = document.createElement('div');
    reasonTitle.className = 'ban-monitor-reason-title';
    reasonTitle.textContent = '📋 Reason for Suspension';

    const reasonText = document.createElement('div');
    reasonText.className = 'ban-monitor-reason-text';
    reasonText.textContent = banReason || 'No specific reason provided by the administrator.';

    reasonSection.appendChild(reasonTitle);
    reasonSection.appendChild(reasonText);

    // Create ban duration section
    const durationSection = this.createBanDurationSection(banUntil);

    // Create support message
    const supportMessage = document.createElement('div');
    supportMessage.className = 'ban-monitor-support-message';
    supportMessage.textContent = 'You have been suspended from using Matimatch. Please contact support if you believe this is a mistake.';

    // Create logout button
    const logoutButton = document.createElement('button');
    logoutButton.className = 'ban-monitor-btn';

    const buttonText = document.createElement('span');
    buttonText.className = 'ban-monitor-btn-text';
    buttonText.textContent = 'OK - Log Me Out';

    logoutButton.appendChild(buttonText);

    // Add button click handler with loading state
    logoutButton.addEventListener('click', () => {
      this.handleBanModalLogout(logoutButton, overlay);
    });

    // Assemble modal
    modal.appendChild(icon);
    modal.appendChild(title);
    modal.appendChild(reasonSection);
    modal.appendChild(durationSection);
    modal.appendChild(supportMessage);
    modal.appendChild(logoutButton);

    overlay.appendChild(modal);

    // Prevent modal from closing when clicking on modal content
    modal.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    // Close modal when clicking outside (optional)
    overlay.addEventListener('click', () => {
      this.handleBanModalLogout(logoutButton, overlay);
    });

    // Add to DOM
    document.body.appendChild(overlay);

    console.log('✅ Ban modal created with proper OOP CSS classes');
  }

  /**
   * Create ban duration section with proper styling
   * @param {string} banUntil - Date when ban will be lifted
   * @returns {HTMLElement} Duration section element
   */
  createBanDurationSection(banUntil) {
    const durationSection = document.createElement('div');
    const isPermanent = !banUntil;

    // Set CSS classes based on ban type
    durationSection.className = isPermanent
      ? 'ban-monitor-duration-section permanent'
      : 'ban-monitor-duration-section temporary';

    const durationTitle = document.createElement('div');
    durationTitle.className = isPermanent
      ? 'ban-monitor-duration-title permanent'
      : 'ban-monitor-duration-title temporary';

    const durationSubtitle = document.createElement('div');
    durationSubtitle.className = isPermanent
      ? 'ban-monitor-duration-subtitle permanent'
      : 'ban-monitor-duration-subtitle temporary';

    if (isPermanent) {
      durationTitle.textContent = '⚠️ Permanent Ban';
      durationSubtitle.textContent = 'This ban does not have an expiration date';
    } else {
      const banEndDate = new Date(banUntil);
      const now = new Date();

      if (banEndDate > now) {
        durationTitle.textContent = '⏰ Ban Duration';
        durationSubtitle.textContent = 'Your ban will be lifted on:';

        const durationDate = document.createElement('div');
        durationDate.className = 'ban-monitor-duration-date temporary';

        const options = {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        };
        durationDate.textContent = banEndDate.toLocaleDateString('en-US', options);

        durationSection.appendChild(durationTitle);
        durationSection.appendChild(durationSubtitle);
        durationSection.appendChild(durationDate);
        return durationSection;
      }
    }

    durationSection.appendChild(durationTitle);
    durationSection.appendChild(durationSubtitle);
    return durationSection;
  }

  /**
   * Handle ban modal logout with button loading state
   * @param {HTMLElement} button - The logout button
   * @param {HTMLElement} overlay - The modal overlay
   */
  handleBanModalLogout(button, overlay) {
    console.log('🔄 Processing ban modal logout...');

    // Add loading state to button
    button.classList.add('loading');
    button.disabled = true;

    // Add closing animation to modal
    const modal = overlay.querySelector('.ban-monitor-modal');
    modal.classList.add('closing');

    // Wait for animations to complete before logout
    setTimeout(() => {
      // Remove modal
      if (overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }

      console.log('✅ Ban modal closed, triggering logout');

      // Trigger logout
      if (this.onForcedLogout) {
        this.onForcedLogout();
      }
    }, 300); // Wait for closing animation
  }

  /**
   * Show ban notification to the user (legacy method - kept for backward compatibility)
   * @param {string} message - Ban message to display
   */
  showBanNotification(message) {
    // This method is now deprecated in favor of showBanModal
    // But kept for any existing code that might call it
    this.showBanModal(message, null);
  }

  /**
   * Get the current authentication token
   * @returns {string|null} - Authentication token
   */
  getToken() {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  }

  /**
   * Set the check interval (for testing or different monitoring frequencies)
   * @param {number} interval - Interval in milliseconds
   */
  setCheckInterval(interval) {
    this.checkInterval = interval;

    // Restart monitoring with new interval if currently running
    if (this.monitorInterval && this.onForcedLogout && this.currentUser) {
      this.startMonitoring(this.onForcedLogout, this.currentUser);
    }
  }

  /**
   * Manually trigger a ban status check (useful for immediate checking after user actions)
   */
  triggerImmediateCheck() {
    console.log('🔄 BanMonitorService: Triggering immediate ban status check');
    this.checkUserBanStatus();
  }
}

export default BanMonitorService;