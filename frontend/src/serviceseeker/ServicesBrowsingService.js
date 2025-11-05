import BaseApiService from '../components/BaseApiService.js';

/**
 * Services Browsing Service Class
 * Handles service browsing, filtering, and service-related operations for service seekers
 */
class ServicesBrowsingService extends BaseApiService {
  constructor() {
    super();
    this.endpoints = {
      browseServices: '/job-posts/browse/services',
      serviceDetails: (serviceId) => `/job-posts/browse/services/${serviceId}`,
      categories: '/categories',
      subcategories: (categoryId) => `/categories/${categoryId}/subcategories`,
      favorites: '/favorites',
      bookings: '/bookings'
    };
  }

  /**
   * Fetch services based on filters
   * @param {Object} filters - Search and filter criteria
   * @returns {Promise<Array>} List of services
   */
  async fetchServices(filters = {}) {
    try {
      const queryParams = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          queryParams.append(key, filters[key]);
        }
      });

      const endpoint = queryParams.toString()
        ? `${this.endpoints.browseServices}?${queryParams}`
        : this.endpoints.browseServices;

      const data = await this.get(endpoint);
      return data.data || [];
    } catch (error) {
      console.error('Error fetching services:', error);
      return [];
    }
  }

  /**
   * Fetch detailed information for a specific service
   * @param {string} serviceId - Service listing ID
   * @returns {Promise<Object>} Service details
   */
  async fetchServiceDetails(serviceId) {
    try {
      if (!serviceId) {
        throw new Error('Service ID is required');
      }

      const data = await this.get(this.endpoints.serviceDetails(serviceId));
      return data.data;
    } catch (error) {
      console.error('Error fetching service details:', error);
      throw error;
    }
  }

  /**
   * Fetch all available categories
   * @returns {Promise<Array>} List of categories
   */
  async fetchCategories() {
    try {
      const data = await this.get(this.endpoints.categories);
      return data.data || [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      return [];
    }
  }

  /**
   * Fetch subcategories for a specific category
   * @param {string} categoryId - Category ID
   * @returns {Promise<Array>} List of subcategories
   */
  async fetchSubcategories(categoryId) {
    try {
      if (!categoryId) {
        return [];
      }

      const data = await this.get(this.endpoints.subcategories(categoryId));
      return data.data || [];
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      return [];
    }
  }

  /**
   * Add service to favorites
   * @param {string} serviceId - Service ID
   * @returns {Promise<Object>} Response data
   */
  async addToFavorites(serviceId) {
    try {
      return await this.post(`${this.endpoints.favorites}/${serviceId}`);
    } catch (error) {
      console.error('Error adding to favorites:', error);
      throw error;
    }
  }

  /**
   * Remove service from favorites
   * @param {string} serviceId - Service ID
   * @returns {Promise<Object>} Response data
   */
  async removeFromFavorites(serviceId) {
    try {
      return await this.delete(`${this.endpoints.favorites}/${serviceId}`);
    } catch (error) {
      console.error('Error removing from favorites:', error);
      throw error;
    }
  }

  /**
   * Apply for a service (create booking request)
   * @param {string} serviceId - Service ID
   * @param {Object} bookingData - Booking details
   * @returns {Promise<Object>} Booking response
   */
  async applyForService(serviceId, bookingData = {}) {
    try {
      return await this.post(this.endpoints.bookings, {
        serviceId,
        ...bookingData
      });
    } catch (error) {
      console.error('Error applying for service:', error);
      throw error;
    }
  }

  /**
   * Format price display for a service
   * @param {Object} service - Service object
   * @returns {string} Formatted price string
   */
  formatPrice(service) {
    if (service.price_type === 'negotiable') {
      return 'Negotiable';
    }
    if (service.base_price) {
      return `₱${service.base_price}`;
    }
    if (service.min_price && service.max_price) {
      return `₱${service.min_price} - ₱${service.max_price}`;
    }
    if (service.min_price) {
      return `From ₱${service.min_price}`;
    }
    return 'Price on request';
  }

  /**
   * Format service location display
   * @param {Object} service - Service object
   * @returns {string} Formatted location string
   */
  formatServiceLocation(service) {
    switch (service.service_location) {
      case 'on_site':
        return 'On-site';
      case 'remote':
        return 'Remote';
      case 'flexible':
        return 'Flexible';
      default:
        return service.service_location || 'Not specified';
    }
  }

  /**
   * Format provider rating display
   * @param {number} rating - Rating value
   * @returns {string} Formatted rating string
   */
  formatProviderRating(rating) {
    return Number(rating) > 0 ? Number(rating).toFixed(1) : 'New';
  }

  /**
   * Check if service description should be truncated
   * @param {string} description - Service description
   * @param {number} maxLength - Maximum length before truncation
   * @returns {string} Truncated or full description
   */
  truncateDescription(description, maxLength = 120) {
    if (description.length > maxLength) {
      return `${description.substring(0, maxLength)}...`;
    }
    return description;
  }

  /**
   * Generate image URL for service
   * @param {string} imagePath - Image path from service data
   * @returns {string} Full image URL
   */
  getImageUrl(imagePath) {
    if (!imagePath) return null;
    return `${this.baseURL.replace('/api', '')}${imagePath}`;
  }

  /**
   * Create default search filters object
   * @returns {Object} Default filters
   */
  createDefaultFilters() {
    return {
      search: '',
      category_id: '',
      subcategory_id: '',
      min_price: '',
      max_price: '',
      location: '',
      service_date: ''
    };
  }

  /**
   * Clear all search filters
   * @param {Function} setFilters - State setter for filters
   */
  clearFilters(setFilters) {
    setFilters(this.createDefaultFilters());
  }

  /**
   * Update a specific filter
   * @param {Object} currentFilters - Current filter state
   * @param {string} key - Filter key to update
   * @param {any} value - New filter value
   * @param {Function} setFilters - State setter for filters
   */
  updateFilter(currentFilters, key, value, setFilters) {
    setFilters(prev => ({ ...prev, [key]: value }));
  }
}

export default ServicesBrowsingService;