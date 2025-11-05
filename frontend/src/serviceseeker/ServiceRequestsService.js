/**
 * Service Requests Service
 * Handles API calls for service applications (My Requests functionality)
 */
import BaseApiService from '../components/BaseApiService';

class ServiceRequestsService extends BaseApiService {
  constructor() {
    super();
  }

  /**
   * Apply to a job post
   * @param {number} listingId - Job post listing ID
   * @param {Object} applicationData - Application details
   * @returns {Promise<Object>} Application result
   */
  async applyToJobPost(listingId, applicationData = {}) {
    try {
      const data = await this.post('/service-requests/apply', {
        listing_id: listingId,
        message: applicationData.message || null,
        proposed_price: applicationData.proposed_price || null,
        proposed_duration: applicationData.proposed_duration || null,
        availability_date: applicationData.availability_date || null
      });

      return data;
    } catch (error) {
      console.error('Error applying to job post:', error);
      throw new Error(`Failed to apply: ${error.message}`);
    }
  }

  /**
   * Get all applications for current user (My Requests)
   * @param {string} status - Filter by status (optional)
   * @returns {Promise<Array>} List of applications
   */
  async getMyRequests(status = null) {
    try {
      const params = {};
      if (status && status !== 'all') {
        params.status = status;
      }

      const data = await this.get('/service-requests/my-requests', params);
      return data.data || [];
    } catch (error) {
      console.error('Error fetching my requests:', error);
      throw new Error(`Failed to fetch requests: ${error.message}`);
    }
  }

  /**
   * Get application statistics
   * @returns {Promise<Object>} Statistics object
   */
  async getStats() {
    try {
      const data = await this.get('/service-requests/stats');
      return data.data || {
        total: 0,
        pending: 0,
        viewed: 0,
        accepted: 0,
        rejected: 0,
        cancelled: 0,
        withdrawn: 0,
        completed: 0
      };
    } catch (error) {
      console.error('Error fetching stats:', error);
      throw new Error(`Failed to fetch statistics: ${error.message}`);
    }
  }

  /**
   * Withdraw an application
   * @param {number} requestId - Request ID to withdraw
   * @returns {Promise<Object>} Withdrawal result
   */
  async withdrawApplication(requestId) {
    try {
      const data = await this.patch(`/service-requests/${requestId}/withdraw`);
      return data;
    } catch (error) {
      console.error('Error withdrawing application:', error);
      throw new Error(`Failed to withdraw application: ${error.message}`);
    }
  }

  /**
   * Check if user already applied to a listing
   * @param {number} listingId - Listing ID to check
   * @returns {Promise<Object>} Check result with already_applied boolean
   */
  async checkAlreadyApplied(listingId) {
    try {
      const data = await this.get(`/service-requests/check-applied/${listingId}`);
      return data;
    } catch (error) {
      console.error('Error checking application status:', error);
      return { already_applied: false };
    }
  }

  /**
   * Get status badge class for styling
   * @param {string} status - Application status
   * @returns {string} CSS class name
   */
  getStatusBadgeClass(status) {
    const statusClasses = {
      pending: 'status-pending',
      viewed: 'status-viewed',
      accepted: 'status-accepted',
      rejected: 'status-rejected',
      cancelled: 'status-cancelled',
      withdrawn: 'status-withdrawn',
      completed: 'status-completed'
    };
    return statusClasses[status] || 'status-default';
  }

  /**
   * Get status display text
   * @param {string} status - Application status
   * @returns {string} Display text
   */
  getStatusText(status) {
    const statusTexts = {
      pending: 'Pending',
      viewed: 'Viewed',
      accepted: 'Accepted',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
      withdrawn: 'Withdrawn',
      completed: 'Completed'
    };
    return statusTexts[status] || status;
  }

  /**
   * Format date for display
   * @param {string} dateString - ISO date string
   * @returns {string} Formatted date
   */
  formatDate(dateString) {
    if (!dateString) return 'N/A';

    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Format price for display
   * @param {number} price - Price value
   * @returns {string} Formatted price
   */
  formatPrice(price) {
    if (!price || price === 0) return 'N/A';
    return `₱${parseFloat(price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

export default ServiceRequestsService;
