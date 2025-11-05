/**
 * Base API Service Class
 * Provides common functionality for all API services
 */
class BaseApiService {
  constructor() {
    this.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  }

  /**
   * Get authentication token from storage
   * @returns {string|null} Authentication token
   */
  getToken() {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  }

  /**
   * Get user data from storage
   * @returns {Object|null} User data
   */
  getUser() {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }

  /**
   * Clear authentication data
   */
  clearAuth() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  }

  /**
   * Make authenticated API request
   * @param {string} endpoint - API endpoint
   * @param {Object} options - Fetch options
   * @returns {Promise<Response>} API response
   */
  async makeRequest(endpoint, options = {}) {
    const token = this.getToken();

    // Build headers object
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    };

    // Only set Content-Type if not explicitly removed (for FormData uploads)
    if (options.headers === undefined || options.headers['Content-Type'] !== undefined) {
      // Set default Content-Type only if headers weren't passed or Content-Type wasn't explicitly set
      if (!options.body || !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const config = {
      ...options,
      headers,
    };

    const response = await fetch(`${this.baseURL}${endpoint}`, config);

    // Handle unauthorized responses
    if (response.status === 401 || response.status === 403) {
      this.clearAuth();
      window.location.href = '/login';
      throw new Error(response.status === 401 ? 'Unauthorized' : 'Forbidden - Invalid or expired token');
    }

    return response;
  }

  /**
   * Make GET request
   * @param {string} endpoint - API endpoint
   * @param {Object} params - Query parameters
   * @returns {Promise<Object>} API response data
   */
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;

    const response = await this.makeRequest(url);
    return response.json();
  }

  /**
   * Make POST request
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request body data
   * @returns {Promise<Object>} API response data
   */
  async post(endpoint, data = {}) {
    const response = await this.makeRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * Make PUT request
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request body data
   * @returns {Promise<Object>} API response data
   */
  async put(endpoint, data = {}) {
    const response = await this.makeRequest(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * Make PATCH request
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request body data
   * @returns {Promise<Object>} API response data
   */
  async patch(endpoint, data = {}) {
    const response = await this.makeRequest(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * Make DELETE request
   * @param {string} endpoint - API endpoint
   * @returns {Promise<Object>} API response data
   */
  async delete(endpoint) {
    const response = await this.makeRequest(endpoint, {
      method: 'DELETE',
    });
    return response.json();
  }

  /**
   * Handle API errors
   * @param {Error} error - Error object
   * @param {Function} setError - Error state setter
   */
  handleError(error, setError) {
    console.error('API Error:', error);
    if (error.message === 'Unauthorized') {
      setError('Session expired. Please login again.');
    } else if (error.name === 'TypeError') {
      setError('Network error. Please check your connection.');
    } else {
      setError(error.message || 'An unexpected error occurred.');
    }
  }
}

export default BaseApiService;