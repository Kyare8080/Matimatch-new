/**
 * UserManagementService - OOP Service Class
 * Encapsulates all user management operations with proper error handling and state management
 */
import BaseApiService from '../components/BaseApiService';

class UserManagementService extends BaseApiService {
  constructor() {
    super();
    this.users = [];
    this.filteredUsers = [];
    this.loading = false;
    this.error = '';
    this.searchTerm = '';
    this.roleFilter = 'all';
    this.statusFilter = 'all';
  }

  /**
   * Fetch all users from the API
   * @returns {Promise<Array>} Array of users
   */
  async fetchUsers() {
    try {
      this.setLoading(true);
      this.clearError();

      const response = await this.makeRequest('/admin/users');

      if (!response.ok) {
        throw new Error(this.getErrorMessage(response.status));
      }

      const data = await response.json();
      const users = this.extractUsersFromResponse(data);
      const transformedUsers = this.transformUsers(users);

      this.setUsers(transformedUsers);
      return transformedUsers;
    } catch (error) {
      this.setError('Failed to load users: ' + error.message);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  /**
   * Extract users array from API response
   * @param {Object} data - API response data
   * @returns {Array} Users array
   */
  extractUsersFromResponse(data) {
    if (Array.isArray(data)) {
      return data;
    } else if (data.users && Array.isArray(data.users)) {
      return data.users;
    } else if (data.data && Array.isArray(data.data)) {
      return data.data;
    }
    return [];
  }

  /**
   * Transform backend user data to frontend format
   * @param {Array} users - Raw users from backend
   * @returns {Array} Transformed users
   */
  transformUsers(users) {
    return users.map(user => ({
      ...user,
      full_name: this.constructFullName(user),
      role: user.user_type || user.role,
      phone_number: user.phone || user.phone_number,
      status: user.is_active ? 'active' : 'inactive',
      email_verified: user.is_verified || user.verification_status === 'verified',
      address: user.address || user.barangay || 'Not provided'
    }));
  }

  /**
   * Construct full name from user data
   * @param {Object} user - User object
   * @returns {string} Full name
   */
  constructFullName(user) {
    if (user.name) return user.name;

    const nameParts = [user.first_name, user.middle_name, user.last_name]
      .filter(Boolean);

    return nameParts.length > 0 ? nameParts.join(' ') : user.username || 'Unknown User';
  }

  /**
   * Get error message based on HTTP status code
   * @param {number} status - HTTP status code
   * @returns {string} Error message
   */
  getErrorMessage(status) {
    const errorMessages = {
      403: 'Access denied. Admin privileges required to view users.',
      500: 'Server error. Database connection or permissions issue.',
      404: 'Users API endpoint not found.',
      401: 'Session expired. Please log in again.'
    };

    return errorMessages[status] || `Failed to fetch users: ${status}`;
  }

  /**
   * Filter users based on search term and filters
   * @returns {Array} Filtered users
   */
  filterUsers() {
    this.filteredUsers = this.users.filter(user => {
      const matchesSearch = this.matchesSearchTerm(user);
      const matchesRole = this.matchesRoleFilter(user);
      const matchesStatus = this.matchesStatusFilter(user);

      return matchesSearch && matchesRole && matchesStatus;
    });

    return this.filteredUsers;
  }

  /**
   * Check if user matches search term
   * @param {Object} user - User object
   * @returns {boolean} Whether user matches search
   */
  matchesSearchTerm(user) {
    if (!this.searchTerm) return true;

    const searchLower = this.searchTerm.toLowerCase();
    const searchableFields = [
      user.full_name,
      user.username,
      user.email
    ];

    return searchableFields.some(field =>
      field && field.toLowerCase().includes(searchLower)
    );
  }

  /**
   * Check if user matches role filter
   * @param {Object} user - User object
   * @returns {boolean} Whether user matches role filter
   */
  matchesRoleFilter(user) {
    return this.roleFilter === 'all' || user.role === this.roleFilter;
  }

  /**
   * Check if user matches status filter
   * @param {Object} user - User object
   * @returns {boolean} Whether user matches status filter
   */
  matchesStatusFilter(user) {
    return this.statusFilter === 'all' || user.status === this.statusFilter;
  }

  /**
   * Suspend a user with reason
   * @param {Object} user - User to suspend
   * @param {string} reason - Reason for suspension
   * @returns {Promise<void>}
   */
  async suspendUser(user, reason) {
    try {
      const response = await this.makeRequest(`/admin/users/${user.user_id}/suspend`, {
        method: 'PUT',
        body: JSON.stringify({ reason })
      });

      if (!response.ok) {
        throw new Error(`Failed to suspend user: ${response.status}`);
      }

      this.updateUserInList(user.user_id, {
        status: 'suspended',
        suspend_reason: reason,
        suspended_at: new Date().toISOString()
      });
    } catch (error) {
      throw new Error('Failed to suspend user: ' + error.message);
    }
  }

  /**
   * Unsuspend a user (restore access)
   * @param {Object} user - User to unsuspend
   * @returns {Promise<void>}
   */
  async unsuspendUser(user) {
    try {
      const response = await this.makeRequest(`/admin/users/${user.user_id}/unsuspend`, {
        method: 'PUT'
      });

      if (!response.ok) {
        throw new Error(`Failed to unsuspend user: ${response.status}`);
      }

      this.updateUserInList(user.user_id, {
        status: 'active',
        suspend_reason: null,
        suspended_at: null
      });
    } catch (error) {
      throw new Error('Failed to unsuspend user: ' + error.message);
    }
  }

  /**
   * Ban a user with duration-based restrictions
   * @param {Object} user - User to ban
   * @param {Object} banData - Ban configuration with duration and reason
   * @returns {Promise<void>}
   */
  async banUser(user, banData) {
    try {
      let banUntil = null;

      // Calculate ban end date based on duration
      if (banData.duration === 'custom') {
        banUntil = new Date(banData.customDate);
      } else {
        const banDate = new Date();
        switch (banData.duration) {
          case '1day':
            banDate.setDate(banDate.getDate() + 1);
            break;
          case '1week':
            banDate.setDate(banDate.getDate() + 7);
            break;
          case '2weeks':
            banDate.setDate(banDate.getDate() + 14);
            break;
          case '1month':
            banDate.setMonth(banDate.getMonth() + 1);
            break;
          default:
            banDate.setDate(banDate.getDate() + 7); // Default to 1 week
        }
        banUntil = banDate;
      }

      const response = await this.makeRequest(`/admin/users/${user.user_id}/ban`, {
        method: 'PUT',
        body: JSON.stringify({
          banType: 'temporary',
          banUntil: banUntil?.toISOString(),
          banReason: banData.reason
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to ban user: ${response.status}`);
      }

      this.updateUserInList(user.user_id, {
        status: 'banned',
        ban_until: banUntil?.toISOString(),
        ban_reason: banData.reason
      });
    } catch (error) {
      throw new Error('Failed to ban user: ' + error.message);
    }
  }

  /**
   * Delete a user
   * @param {Object} user - User to delete
   * @returns {Promise<void>}
   */
  async deleteUser(user) {
    try {
      const response = await this.makeRequest(`/admin/users/${user.user_id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete user: ${response.status}`);
      }

      this.removeUserFromList(user.user_id);
    } catch (error) {
      throw new Error('Failed to delete user: ' + error.message);
    }
  }

  /**
   * Calculate ban end date
   * @param {number} days - Number of days to ban
   * @returns {Date} Ban end date
   */
  calculateBanEndDate(days) {
    const banDate = new Date();
    banDate.setDate(banDate.getDate() + parseInt(days));
    return banDate;
  }

  /**
   * Update user in the users list
   * @param {number} userId - User ID
   * @param {Object} updates - Updates to apply
   */
  updateUserInList(userId, updates) {
    this.users = this.users.map(user =>
      user.user_id === userId ? { ...user, ...updates } : user
    );
    this.filterUsers();
  }

  /**
   * Remove user from the users list
   * @param {number} userId - User ID to remove
   */
  removeUserFromList(userId) {
    this.users = this.users.filter(user => user.user_id !== userId);
    this.filterUsers();
  }

  // Getters and Setters
  setUsers(users) {
    this.users = users;
    this.filterUsers();
  }

  setLoading(loading) {
    this.loading = loading;
  }

  setError(error) {
    this.error = error;
  }

  clearError() {
    this.error = '';
  }

  setSearchTerm(searchTerm) {
    this.searchTerm = searchTerm;
    this.filterUsers();
  }

  setRoleFilter(roleFilter) {
    this.roleFilter = roleFilter;
    this.filterUsers();
  }

  setStatusFilter(statusFilter) {
    this.statusFilter = statusFilter;
    this.filterUsers();
  }

  getUsers() {
    return this.users;
  }

  getFilteredUsers() {
    return this.filteredUsers;
  }

  isLoading() {
    return this.loading;
  }

  getError() {
    return this.error;
  }
}

export default UserManagementService;