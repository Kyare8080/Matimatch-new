import BaseApiService from './BaseApiService.js';

/**
 * Dashboard Data Service Class
 * Handles dashboard data management, user profile, and general dashboard operations
 */
class DashboardDataService extends BaseApiService {
  constructor() {
    super();
    this.endpoints = {
      profile: '/auth/profile',
      logout: '/auth/logout',
      bookings: '/bookings',
      reviews: '/reviews',
      notifications: '/notifications',
      favorites: '/favorites',
      requests: '/requests',
      analytics: '/analytics'
    };
  }

  /**
   * Initialize dashboard with user profile and basic data
   * @returns {Promise<Object>} User profile data
   */
  async initializeDashboard() {
    try {
      const token = this.getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const profileData = await this.get(this.endpoints.profile);
      return profileData.user;
    } catch (error) {
      console.error('Dashboard initialization error:', error);
      throw error;
    }
  }

  /**
   * Fetch user bookings
   * @returns {Promise<Array>} List of bookings
   */
  async fetchBookings() {
    try {
      const data = await this.get(this.endpoints.bookings);
      return data.bookings || [];
    } catch (error) {
      console.error('Error fetching bookings:', error);
      return [];
    }
  }

  /**
   * Fetch user reviews
   * @returns {Promise<Array>} List of reviews
   */
  async fetchReviews() {
    try {
      const data = await this.get(this.endpoints.reviews);
      return data.reviews || [];
    } catch (error) {
      console.error('Error fetching reviews:', error);
      return [];
    }
  }

  /**
   * Fetch user notifications
   * @returns {Promise<Array>} List of notifications
   */
  async fetchNotifications() {
    try {
      const data = await this.get(this.endpoints.notifications);
      if (data.success && data.data?.notifications) {
        // Format notifications for frontend consumption
        return data.data.notifications.map(notification => ({
          id: notification.id,
          message: notification.message,
          type: notification.type,
          time: this.formatNotificationTime(notification.created_at),
          is_read: notification.is_read,
          reference_type: notification.reference_type,
          reference_id: notification.reference_id,
          title: notification.title
        }));
      }
      return [];
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  }

  /**
   * Fetch user favorites
   * @returns {Promise<Array>} List of favorite services
   */
  async fetchFavorites() {
    try {
      const response = await this.get(this.endpoints.favorites);
      console.log('🔍 Favorites API response:', response);

      // Handle the actual API response format: { success: true, data: [...] }
      if (response.success && response.data) {
        console.log(`✅ Loaded ${response.data.length} favorites from database`);
        return response.data;
      }

      // Fallback for different response formats
      return response.favorites || response.data || [];
    } catch (error) {
      console.error('Error fetching favorites:', error);
      return [];
    }
  }

  /**
   * Fetch user requests (for service seekers)
   * @returns {Promise<Array>} List of service requests
   */
  async fetchRequests() {
    try {
      const data = await this.get(this.endpoints.requests);
      return data.requests || [];
    } catch (error) {
      console.error('Error fetching requests:', error);
      return [];
    }
  }

  /**
   * Logout user
   * @returns {Promise<void>}
   */
  async logout() {
    try {
      await this.post(this.endpoints.logout);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearAuth();
    }
  }

  /**
   * Update user profile
   * @param {Object} profileData - Updated profile data
   * @returns {Promise<Object>} Updated user data
   */
  async updateProfile(profileData) {
    try {
      const data = await this.put(this.endpoints.profile, profileData);
      return data.user;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  }

  /**
   * Create mock dashboard data (temporary until real API endpoints are available)
   * @returns {Object} Mock dashboard data
   */
  createMockDashboardData() {
    return {
      services: [
        {
          id: 1,
          title: "Professional Web Development",
          description: "Custom websites and web applications",
          provider_name: "TechPro Solutions",
          price: 150,
          rating: 4.9,
          category: "IT Services",
          image: null
        },
        {
          id: 2,
          title: "Home Cleaning Service",
          description: "Professional house cleaning and maintenance",
          provider_name: "CleanCorp",
          price: 75,
          rating: 4.7,
          category: "Home Services",
          image: null
        },
        {
          id: 3,
          title: "Personal Fitness Training",
          description: "One-on-one fitness coaching sessions",
          provider_name: "FitLife Trainers",
          price: 60,
          rating: 4.8,
          category: "Health & Fitness",
          image: null
        }
      ],
      bookings: [
        {
          id: 1,
          service_title: "Web Development",
          provider_name: "TechPro Solutions",
          date: "2024-01-25",
          time: "10:00 AM",
          status: "Confirmed",
          price: 150
        },
        {
          id: 2,
          service_title: "Home Cleaning",
          provider_name: "CleanCorp",
          date: "2024-01-22",
          time: "2:00 PM",
          status: "Completed",
          price: 75
        }
      ],
      reviews: [
        {
          id: 1,
          service: "Web Development",
          provider: "TechPro Solutions",
          rating: 5,
          comment: "Excellent work! Professional and delivered on time.",
          date: "2024-01-18"
        }
      ],
      messages: [],
      favorites: [
        {
          id: 1,
          title: "Professional Web Development",
          provider: "TechPro Solutions",
          price: 150,
          rating: 4.9
        }
      ],
      requests: [
        {
          id: 1,
          title: "Need a Wedding Photographer",
          description: "Looking for a professional photographer for my wedding on June 15th",
          budget: "$500-800",
          status: "Active",
          responses: 5
        }
      ],
      notifications: [
        {
          id: 1,
          message: "New response to your Wedding Photographer request",
          time: "1 hour ago",
          type: "request"
        }
      ],
      searchHistory: [
        {
          query: "web development",
          results: 15,
          date: "2024-01-20"
        }
      ]
    };
  }

  /**
   * Format location display
   * @param {Object} user - User object
   * @returns {string} Formatted location string
   */
  formatLocation(user) {
    if (user?.profile?.barangay && user?.profile?.address) {
      return `${user.profile.address}, Barangay ${user.profile.barangay}, Mati City, Davao Oriental`;
    } else if (user?.profile?.barangay) {
      return `Barangay ${user.profile.barangay}, Mati City, Davao Oriental`;
    } else if (user?.location) {
      return user.location;
    } else {
      return 'Mati City, Davao Oriental';
    }
  }

  /**
   * Handle booking actions
   * @param {string} bookingId - Booking ID
   * @param {string} action - Action to perform
   * @returns {Promise<Object>} Action result
   */
  async handleBookingAction(bookingId, action) {
    try {
      switch (action) {
        case 'cancel':
          return await this.put(`${this.endpoints.bookings}/${bookingId}/cancel`);
        case 'reschedule':
          return await this.put(`${this.endpoints.bookings}/${bookingId}/reschedule`);
        case 'complete':
          return await this.put(`${this.endpoints.bookings}/${bookingId}/complete`);
        default:
          console.log(`Booking ${action} for ${bookingId}`);
          return { success: true };
      }
    } catch (error) {
      console.error(`Error performing booking ${action}:`, error);
      throw error;
    }
  }

  /**
   * Handle request actions
   * @param {string} requestId - Request ID
   * @param {string} action - Action to perform
   * @returns {Promise<Object>} Action result
   */
  async handleRequestAction(requestId, action) {
    try {
      switch (action) {
        case 'edit':
          return await this.put(`${this.endpoints.requests}/${requestId}`);
        case 'delete':
          return await this.delete(`${this.endpoints.requests}/${requestId}`);
        case 'view':
          return await this.get(`${this.endpoints.requests}/${requestId}`);
        default:
          console.log(`Request ${action} for ${requestId}`);
          return { success: true };
      }
    } catch (error) {
      console.error(`Error performing request ${action}:`, error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   * @param {string} notificationId - Notification ID
   * @returns {Promise<Object>} Result
   */
  async markNotificationAsRead(notificationId) {
    try {
      // Use PUT as fallback if PATCH is not available
      if (typeof this.patch === 'function') {
        return await this.patch(`${this.endpoints.notifications}/${notificationId}/read`);
      } else {
        return await this.put(`${this.endpoints.notifications}/${notificationId}/read`);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   * @returns {Promise<Object>} Result
   */
  async markAllNotificationsAsRead() {
    try {
      // Use PUT as fallback if PATCH is not available
      if (typeof this.patch === 'function') {
        return await this.patch(`${this.endpoints.notifications}/mark-all-read`);
      } else {
        return await this.put(`${this.endpoints.notifications}/mark-all-read`);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Delete a specific notification
   * @param {string} notificationId - Notification ID
   * @returns {Promise<Object>} Result
   */
  async deleteNotification(notificationId) {
    try {
      return await this.delete(`${this.endpoints.notifications}/${notificationId}`);
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Clear all notifications
   * @returns {Promise<Object>} Result
   */
  async clearAllNotifications() {
    try {
      return await this.delete(this.endpoints.notifications);
    } catch (error) {
      console.error('Error clearing notifications:', error);
      throw error;
    }
  }

  /**
   * Format notification time for display
   * @param {string} timestamp - ISO timestamp
   * @returns {string} Formatted time string
   */
  formatNotificationTime(timestamp) {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
      if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

      return date.toLocaleDateString();
    } catch (error) {
      return 'Recently';
    }
  }
}

export default DashboardDataService;