import BaseApiService from '../components/BaseApiService.js';

/**
 * Admin Service Class
 * Handles admin-specific operations like user management, categories, verification
 */
class AdminService extends BaseApiService {
  constructor() {
    super();
    this.endpoints = {
      users: '/admin/users',
      categories: '/admin/categories',
      verification: '/admin/verification',
      analytics: '/admin/analytics',
      reports: '/admin/reports',
      settings: '/admin/settings'
    };
  }

  /**
   * Fetch all users with pagination and filters
   * @param {Object} filters - Filter criteria
   * @returns {Promise<Object>} Users data with pagination
   */
  async fetchUsers(filters = {}) {
    try {
      const data = await this.get(this.endpoints.users, filters);
      return data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  }

  /**
   * Update user status (activate, deactivate, suspend)
   * @param {string} userId - User ID
   * @param {string} status - New status
   * @returns {Promise<Object>} Updated user data
   */
  async updateUserStatus(userId, status) {
    try {
      return await this.put(`${this.endpoints.users}/${userId}/status`, { status });
    } catch (error) {
      console.error('Error updating user status:', error);
      throw error;
    }
  }

  /**
   * Fetch all categories
   * @returns {Promise<Array>} Categories list
   */
  async fetchCategories() {
    try {
      const data = await this.get(this.endpoints.categories);
      return data.categories || [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      return [];
    }
  }

  /**
   * Create a new category
   * @param {Object} categoryData - Category data
   * @returns {Promise<Object>} Created category
   */
  async createCategory(categoryData) {
    try {
      return await this.post(this.endpoints.categories, categoryData);
    } catch (error) {
      console.error('Error creating category:', error);
      throw error;
    }
  }

  /**
   * Update an existing category
   * @param {string} categoryId - Category ID
   * @param {Object} categoryData - Updated category data
   * @returns {Promise<Object>} Updated category
   */
  async updateCategory(categoryId, categoryData) {
    try {
      return await this.put(`${this.endpoints.categories}/${categoryId}`, categoryData);
    } catch (error) {
      console.error('Error updating category:', error);
      throw error;
    }
  }

  /**
   * Delete a category
   * @param {string} categoryId - Category ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteCategory(categoryId) {
    try {
      return await this.delete(`${this.endpoints.categories}/${categoryId}`);
    } catch (error) {
      console.error('Error deleting category:', error);
      throw error;
    }
  }

  /**
   * Fetch verification requests
   * @param {Object} filters - Filter criteria
   * @returns {Promise<Array>} Verification requests
   */
  async fetchVerificationRequests(filters = {}) {
    try {
      const data = await this.get(this.endpoints.verification, filters);
      return data.requests || [];
    } catch (error) {
      console.error('Error fetching verification requests:', error);
      return [];
    }
  }

  /**
   * Process verification request
   * @param {string} requestId - Request ID
   * @param {string} action - Action (approve, reject)
   * @param {string} reason - Reason for rejection (if applicable)
   * @returns {Promise<Object>} Processing result
   */
  async processVerificationRequest(requestId, action, reason = '') {
    try {
      return await this.post(`${this.endpoints.verification}/${requestId}/${action}`, { reason });
    } catch (error) {
      console.error('Error processing verification request:', error);
      throw error;
    }
  }

  /**
   * Fetch admin analytics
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
   * Generate reports
   * @param {Object} reportConfig - Report configuration
   * @returns {Promise<Object>} Report data
   */
  async generateReport(reportConfig) {
    try {
      return await this.post(this.endpoints.reports, reportConfig);
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  }

  /**
   * Create mock admin dashboard data
   * @returns {Object} Mock admin data
   */
  createMockAdminData() {
    return {
      stats: {
        totalUsers: 1247,
        totalProviders: 423,
        totalSeekers: 824,
        totalBookings: 1856,
        totalRevenue: 45890,
        activeListings: 892,
        pendingVerifications: 23,
        newRegistrations: 45
      },
      users: [
        {
          id: 1,
          name: "John Smith",
          email: "john@example.com",
          type: "service_provider",
          status: "active",
          joinDate: "2024-01-15",
          verificationStatus: "verified"
        },
        {
          id: 2,
          name: "Sarah Johnson",
          email: "sarah@example.com",
          type: "service_seeker",
          status: "active",
          joinDate: "2024-01-20",
          verificationStatus: "pending"
        }
      ],
      categories: [
        {
          id: 1,
          name: "Web Development",
          description: "Website and web application development services",
          subcategories: ["Frontend", "Backend", "Full Stack"],
          listingsCount: 125,
          status: "active"
        },
        {
          id: 2,
          name: "Graphic Design",
          description: "Logo design, branding, and visual design services",
          subcategories: ["Logo Design", "Branding", "Print Design"],
          listingsCount: 89,
          status: "active"
        }
      ],
      verificationRequests: [
        {
          id: 1,
          userName: "Mike Wilson",
          userType: "service_provider",
          submittedDate: "2024-01-22",
          status: "pending",
          documentsCount: 3
        },
        {
          id: 2,
          userName: "Lisa Brown",
          userType: "service_provider",
          submittedDate: "2024-01-21",
          status: "pending",
          documentsCount: 2
        }
      ],
      recentActivities: [
        {
          id: 1,
          type: "user_registration",
          description: "New service provider registered: Alex Turner",
          timestamp: "2 hours ago"
        },
        {
          id: 2,
          type: "booking_completed",
          description: "Booking completed: Web Development by John Smith",
          timestamp: "4 hours ago"
        },
        {
          id: 3,
          type: "verification_approved",
          description: "Verification approved for Sarah Johnson",
          timestamp: "6 hours ago"
        }
      ],
      analytics: {
        userGrowth: [
          { month: "Oct", providers: 45, seekers: 78 },
          { month: "Nov", providers: 52, seekers: 89 },
          { month: "Dec", providers: 61, seekers: 95 },
          { month: "Jan", providers: 68, seekers: 102 }
        ],
        bookingStats: [
          { category: "Web Development", bookings: 245, revenue: 12500 },
          { category: "Graphic Design", bookings: 189, revenue: 8900 },
          { category: "Home Services", bookings: 156, revenue: 6800 }
        ]
      }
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
   * Get status badge class for users
   * @param {string} status - Status value
   * @returns {string} CSS class for status badge
   */
  getStatusBadgeClass(status) {
    const statusClasses = {
      'active': 'status-active',
      'inactive': 'status-inactive',
      'suspended': 'status-suspended',
      'pending': 'status-pending',
      'verified': 'status-verified',
      'rejected': 'status-rejected'
    };
    return statusClasses[status?.toLowerCase()] || 'status-default';
  }

  /**
   * Calculate percentage change
   * @param {number} current - Current value
   * @param {number} previous - Previous value
   * @returns {Object} Change data with percentage and direction
   */
  calculateChange(current, previous) {
    if (previous === 0) return { percentage: 0, direction: 'neutral' };

    const change = ((current - previous) / previous) * 100;
    return {
      percentage: Math.abs(change).toFixed(1),
      direction: change > 0 ? 'positive' : change < 0 ? 'negative' : 'neutral'
    };
  }
}

export default AdminService;