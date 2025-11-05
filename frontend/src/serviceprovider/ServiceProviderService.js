import BaseApiService from '../components/BaseApiService.js';

/**
 * Service Provider Service Class
 * Handles service provider specific operations like listings, appointments, analytics
 */
class ServiceProviderService extends BaseApiService {
  constructor() {
    super();
    this.endpoints = {
      listings: '/provider/listings',
      appointments: '/provider/appointments',
      analytics: '/provider/analytics',
      earnings: '/provider/earnings',
      stats: '/provider/stats',
      jobPosts: '/job-posts'
    };
  }

  /**
   * Fetch provider listings/job posts
   * @returns {Promise<Array>} List of job posts
   */
  async fetchListings() {
    try {
      const data = await this.get(this.endpoints.jobPosts);
      return data.data || [];
    } catch (error) {
      console.error('Error fetching listings:', error);
      return [];
    }
  }

  /**
   * Create a new job listing
   * @param {Object} listingData - Job listing data
   * @returns {Promise<Object>} Created listing
   */
  async createListing(listingData) {
    try {
      return await this.post(this.endpoints.jobPosts, listingData);
    } catch (error) {
      console.error('Error creating listing:', error);
      throw error;
    }
  }

  /**
   * Update an existing job listing
   * @param {string} listingId - Listing ID
   * @param {Object} listingData - Updated listing data
   * @returns {Promise<Object>} Updated listing
   */
  async updateListing(listingId, listingData) {
    try {
      return await this.put(`${this.endpoints.jobPosts}/${listingId}`, listingData);
    } catch (error) {
      console.error('Error updating listing:', error);
      throw error;
    }
  }

  /**
   * Delete a job listing
   * @param {string} listingId - Listing ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteListing(listingId) {
    try {
      return await this.delete(`${this.endpoints.jobPosts}/${listingId}`);
    } catch (error) {
      console.error('Error deleting listing:', error);
      throw error;
    }
  }

  /**
   * Fetch provider appointments
   * @returns {Promise<Array>} List of appointments
   */
  async fetchAppointments() {
    try {
      const data = await this.get(this.endpoints.appointments);
      return data.appointments || [];
    } catch (error) {
      console.error('Error fetching appointments:', error);
      return [];
    }
  }

  /**
   * Update appointment status
   * @param {string} appointmentId - Appointment ID
   * @param {string} status - New status
   * @returns {Promise<Object>} Updated appointment
   */
  async updateAppointmentStatus(appointmentId, status) {
    try {
      return await this.put(`${this.endpoints.appointments}/${appointmentId}`, { status });
    } catch (error) {
      console.error('Error updating appointment status:', error);
      throw error;
    }
  }

  /**
   * Fetch provider analytics data
   * @returns {Promise<Object>} Analytics data
   */
  async fetchAnalytics() {
    try {
      const data = await this.get(this.endpoints.analytics);
      return data.analytics || {};
    } catch (error) {
      console.error('Error fetching analytics:', error);
      return {};
    }
  }

  /**
   * Fetch provider earnings
   * @returns {Promise<Array>} List of earnings
   */
  async fetchEarnings() {
    try {
      const data = await this.get(this.endpoints.earnings);
      return data.earnings || [];
    } catch (error) {
      console.error('Error fetching earnings:', error);
      return [];
    }
  }

  /**
   * Fetch provider statistics
   * @returns {Promise<Object>} Provider stats
   */
  async fetchStats() {
    try {
      const data = await this.get(this.endpoints.stats);
      return data.stats || {};
    } catch (error) {
      console.error('Error fetching stats:', error);
      return {};
    }
  }

  /**
   * Handle appointment actions
   * @param {string} appointmentId - Appointment ID
   * @param {string} action - Action to perform
   * @returns {Promise<Object>} Action result
   */
  async handleAppointmentAction(appointmentId, action) {
    try {
      switch (action) {
        case 'accept':
          return await this.updateAppointmentStatus(appointmentId, 'confirmed');
        case 'cancel':
          return await this.updateAppointmentStatus(appointmentId, 'cancelled');
        case 'complete':
          return await this.updateAppointmentStatus(appointmentId, 'completed');
        case 'reschedule':
          // This would typically open a reschedule modal
          console.log(`Reschedule appointment ${appointmentId}`);
          return { success: true, action: 'reschedule' };
        default:
          console.log(`Appointment ${action} for ${appointmentId}`);
          return { success: true };
      }
    } catch (error) {
      console.error(`Error performing appointment ${action}:`, error);
      throw error;
    }
  }

  /**
   * Handle listing actions
   * @param {string} listingId - Listing ID
   * @param {string} action - Action to perform
   * @returns {Promise<Object>} Action result
   */
  async handleListingAction(listingId, action) {
    try {
      switch (action) {
        case 'edit':
          // This would typically open an edit modal
          console.log(`Edit listing ${listingId}`);
          return { success: true, action: 'edit' };
        case 'delete':
          return await this.deleteListing(listingId);
        case 'pause':
          return await this.updateListing(listingId, { status: 'paused' });
        case 'activate':
          return await this.updateListing(listingId, { status: 'active' });
        default:
          console.log(`Listing ${action} for ${listingId}`);
          return { success: true };
      }
    } catch (error) {
      console.error(`Error performing listing ${action}:`, error);
      throw error;
    }
  }

  /**
   * Create mock provider dashboard data
   * @returns {Object} Mock provider data
   */
  createMockProviderData() {
    return {
      totalBookings: 127,
      rating: 4.8,
      revenue: 15420,
      activeListings: 8,
      listings: [
        {
          id: 1,
          title: "Professional Web Development",
          description: "Custom websites and web applications",
          price: 150,
          status: "Active",
          category: "IT Services",
          bookings: 23
        },
        {
          id: 2,
          title: "Logo Design & Branding",
          description: "Creative logo design and brand identity",
          price: 75,
          status: "Active",
          category: "Design",
          bookings: 18
        }
      ],
      appointments: [
        {
          id: 1,
          client: "John Smith",
          service: "Web Development",
          date: "2024-01-20",
          time: "10:00 AM",
          status: "Confirmed",
          price: 150
        },
        {
          id: 2,
          client: "Sarah Johnson",
          service: "Logo Design",
          date: "2024-01-21",
          time: "2:00 PM",
          status: "Pending",
          price: 75
        }
      ],
      reviews: [
        {
          id: 1,
          client: "John Smith",
          service: "Web Development",
          rating: 5,
          comment: "Excellent work! Delivered exactly what I needed.",
          date: "2024-01-15"
        }
      ],
      analytics: {
        monthlyBookings: [
          { month: "Oct", bookings: 18, revenue: 2100 },
          { month: "Nov", bookings: 25, revenue: 3200 },
          { month: "Dec", bookings: 32, revenue: 4800 },
          { month: "Jan", bookings: 28, revenue: 3900 }
        ],
        topServices: [
          { service: "Web Development", bookings: 45, revenue: 6750 },
          { service: "SEO Optimization", bookings: 38, revenue: 3420 },
          { service: "Logo Design", bookings: 32, revenue: 2400 }
        ]
      },
      earnings: [
        {
          id: 1,
          client: "John Smith",
          service: "Web Development",
          amount: 150,
          date: "2024-01-15",
          status: "Paid"
        },
        {
          id: 2,
          client: "Sarah Johnson",
          service: "Logo Design",
          amount: 75,
          date: "2024-01-12",
          status: "Paid"
        }
      ],
      notifications: []
    };
  }

  /**
   * Format currency amount
   * @param {number} amount - Amount to format
   * @param {string} currency - Currency symbol
   * @returns {string} Formatted currency string
   */
  formatCurrency(amount, currency = '$') {
    if (amount === undefined || amount === null || isNaN(amount)) {
      return `${currency}0`;
    }
    return `${currency}${Number(amount).toLocaleString()}`;
  }

  /**
   * Calculate completion rate
   * @param {number} completed - Number of completed services
   * @param {number} total - Total number of services
   * @returns {string} Completion rate percentage
   */
  calculateCompletionRate(completed, total) {
    if (total === 0) return '0%';
    return `${((completed / total) * 100).toFixed(1)}%`;
  }

  /**
   * Get status badge class
   * @param {string} status - Status value
   * @returns {string} CSS class for status badge
   */
  getStatusBadgeClass(status) {
    const statusClasses = {
      'active': 'status-active',
      'pending': 'status-pending',
      'completed': 'status-completed',
      'cancelled': 'status-cancelled',
      'confirmed': 'status-confirmed',
      'paid': 'status-paid'
    };
    return statusClasses[status?.toLowerCase()] || 'status-default';
  }
}

export default ServiceProviderService;