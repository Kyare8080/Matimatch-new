import BaseApiService from '../components/BaseApiService.js';

/**
 * JobPostingsService - Handles all API operations for job postings
 * OOP service class for managing job posts CRUD operations
 */
export class JobPostingsService extends BaseApiService {
  constructor() {
    super();
  }

  /**
   * Fetch all job posts for the current user
   */
  async fetchJobPosts() {
    try {
      const data = await this.get('/job-posts', { include_inactive: 'true' });
      return data.data || [];
    } catch (error) {
      console.error('Error fetching job posts:', error);
      throw new Error(`Failed to fetch job posts: ${error.message}`);
    }
  }

  /**
   * Fetch categories for dropdown
   */
  async fetchCategories() {
    try {
      const data = await this.get('/categories');
      return data.categories || [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }
  }

  /**
   * Fetch subcategories by category ID
   */
  async fetchSubcategories(categoryId) {
    try {
      const data = await this.get(`/categories/${categoryId}/subcategories`);
      return data.data || [];
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      throw new Error(`Failed to fetch subcategories: ${error.message}`);
    }
  }

  /**
   * Create a new job post
   */
  async createJobPost(formData) {
    try {
      // Log what we're sending
      console.log('📤 Sending FormData to backend...');
      for (let pair of formData.entries()) {
        console.log(`  ${pair[0]}: ${pair[1]}`);
      }

      const response = await this.makeRequest('/job-posts', {
        method: 'POST',
        body: formData, // FormData object for file uploads
        headers: {} // Don't set Content-Type for FormData - browser will set it with boundary
      });

      console.log('📥 Response status:', response.status, response.statusText);

      if (!response.ok) {
        const responseText = await response.text();
        console.error('❌ Raw backend error response:', responseText);

        let errorData;
        try {
          errorData = JSON.parse(responseText);
        } catch (e) {
          errorData = { message: responseText || 'Unknown error' };
        }

        console.error('❌ Parsed backend error:', errorData);
        throw new Error(errorData.message || errorData.error || `Failed to create job post: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating job post:', error);
      throw error;
    }
  }

  /**
   * Update an existing job post
   */
  async updateJobPost(postId, formData) {
    try {
      const response = await this.makeRequest(`/job-posts/${postId}`, {
        method: 'PUT',
        body: formData, // FormData object for file uploads
        headers: {} // Don't set Content-Type for FormData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to update job post: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating job post:', error);
      throw error;
    }
  }

  /**
   * Delete a job post
   */
  async deleteJobPost(postId) {
    try {
      const response = await this.makeRequest(`/job-posts/${postId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete job post: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting job post:', error);
      throw error;
    }
  }

  /**
   * Toggle job post active status
   */
  async toggleJobPostStatus(postId) {
    try {
      const response = await this.makeRequest(`/job-posts/${postId}/toggle`, {
        method: 'PATCH'
      });

      if (!response.ok) {
        throw new Error(`Failed to toggle job post status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error toggling job post status:', error);
      throw error;
    }
  }

  /**
   * Fetch subcategory pricing information
   */
  async fetchSubcategoryPricing(subcategoryId) {
    try {
      const data = await this.get(`/subcategories/${subcategoryId}/pricing`);
      return data;
    } catch (error) {
      console.warn('Failed to fetch subcategory pricing:', error);
      return null; // Pricing info is optional
    }
  }
}

/**
 * JobPostingsUIService - Handles UI operations and formatting
 * Separates UI logic from API logic
 */
export class JobPostingsUIService {
  /**
   * Format date string for display
   */
  formatDate(dateString) {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString();
  }

  /**
   * Format budget for display
   */
  formatBudget(min, max, type) {
    if (type === 'negotiable') return 'Negotiable';
    if (!min && !max) return 'Not specified';
    if (min && max) return `₱${min.toLocaleString()} - ₱${max.toLocaleString()}`;
    if (min) return `₱${min.toLocaleString()}+`;
    if (max) return `Up to ₱${max.toLocaleString()}`;
    return 'Not specified';
  }

  /**
   * Get urgency color based on urgency level
   */
  getUrgencyColor(urgency) {
    switch (urgency) {
      case 'urgent': return '#f59e0b';
      case 'normal': return '#f59e0b';
      case 'flexible': return '#f59e0b';
      default: return '#f59e0b';
    }
  }

  /**
   * Filter job posts based on search term
   */
  filterJobPosts(jobPosts, searchTerm) {
    if (!searchTerm) return jobPosts;

    const lowerSearch = searchTerm.toLowerCase();
    return jobPosts.filter(post =>
      post.title?.toLowerCase().includes(lowerSearch) ||
      post.description?.toLowerCase().includes(lowerSearch) ||
      post.category_name?.toLowerCase().includes(lowerSearch) ||
      post.subcategory_name?.toLowerCase().includes(lowerSearch)
    );
  }

  /**
   * Create default form data
   */
  createDefaultFormData() {
    return {
      title: '',
      description: '',
      category_id: '',
      subcategory_id: '',
      budget_min: '',
      budget_max: '',
      budget_type: 'fixed',
      estimated_duration: '',
      duration_unit: 'hours',
      base_price: '',
      service_date: '',
      service_time: '',
      expiry_type: 'until_changed',
      expiry_datetime: '',
      location: 'provider_location',
      custom_location: '',
      is_active: true
    };
  }

  /**
   * Validate form data
   */
  validateFormData(formData) {
    const errors = {};

    if (!formData.title?.trim()) {
      errors.title = 'Job title is required';
    }

    if (!formData.description?.trim()) {
      errors.description = 'Job description is required';
    }

    if (!formData.category_id) {
      errors.category_id = 'Category is required';
    }

    if (!formData.subcategory_id) {
      errors.subcategory_id = 'Subcategory is required';
    }

    if (formData.budget_type === 'fixed' && !formData.base_price) {
      errors.base_price = 'Price is required for fixed pricing';
    }

    if (formData.budget_type === 'hourly' && (!formData.budget_min || !formData.budget_max)) {
      errors.budget_range = 'Budget range is required for hourly pricing';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }

  /**
   * Process job post data for display
   */
  processJobPostForDisplay(post) {
    return {
      ...post,
      formattedDate: this.formatDate(post.created_at),
      formattedUpdated: this.formatDate(post.updated_at),
      formattedBudget: this.formatBudget(post.min_price, post.max_price, post.price_type),
      urgencyColor: this.getUrgencyColor(post.urgency)
    };
  }

  /**
   * Create FormData object for API submission
   */
  createFormDataForSubmission(formData, selectedImages, imagesToDelete = []) {
    const submitFormData = new FormData();

    // Add text fields
    Object.keys(formData).forEach(key => {
      if (formData[key] !== null && formData[key] !== undefined) {
        submitFormData.append(key, formData[key]);
      }
    });

    // Add images
    selectedImages.forEach((file, index) => {
      submitFormData.append('images', file);
    });

    // Add images to delete (for updates)
    if (imagesToDelete.length > 0) {
      submitFormData.append('imagesToDelete', JSON.stringify(imagesToDelete));
    }

    return submitFormData;
  }

  /**
   * Show success message with animation
   */
  showSuccessMessage(message, action, setSuccessMessage, setShowSuccessAnimation, setSuccessAction) {
    setSuccessMessage(message);
    setSuccessAction(action);
    setShowSuccessAnimation(true);

    setTimeout(() => {
      setShowSuccessAnimation(false);
      setTimeout(() => {
        setSuccessMessage('');
        setSuccessAction('');
      }, 300);
    }, 3000);
  }

  /**
   * Parse images from job post data
   */
  parseJobImages(images) {
    try {
      if (!images) return [];
      return typeof images === 'string' ? JSON.parse(images) : images;
    } catch (error) {
      console.error('Error parsing job images:', error);
      return [];
    }
  }

  /**
   * Format location display text
   */
  formatLocationDisplay(location) {
    const locationMap = {
      'provider_location': 'My Location',
      'client_location': 'Client Location',
      'remote': 'Remote',
      'both': 'Both Locations'
    };
    return locationMap[location] || location || 'Not specified';
  }

  /**
   * Format date and time for input fields
   */
  formatDateForInput(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0]; // YYYY-MM-DD format
  }

  formatDateTimeForInput(dateTimeString) {
    if (!dateTimeString) return '';
    const date = new Date(dateTimeString);
    return date.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM format
  }

  formatTimeForInput(timeString) {
    if (!timeString) return '';
    // If it's already in HH:MM format, return as is
    if (timeString.match(/^\d{2}:\d{2}$/)) return timeString;
    // If it's in HH:MM:SS format, remove seconds
    if (timeString.match(/^\d{2}:\d{2}:\d{2}$/)) return timeString.slice(0, 5);
    return timeString;
  }
}

/**
 * ImageHandlerService - Handles image operations
 * Separate class for image-related functionality
 */
export class ImageHandlerService {
  constructor() {
    this.maxImages = 5;
    this.maxSize = 5 * 1024 * 1024; // 5MB
    this.validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  }

  /**
   * Validate selected image files
   */
  validateImageFiles(files) {
    const errors = [];
    const validFiles = [];

    files.forEach(file => {
      if (!this.validTypes.includes(file.type)) {
        errors.push(`${file.name} is not a valid image format. Please use JPG, PNG, or WebP.`);
        return;
      }
      if (file.size > this.maxSize) {
        errors.push(`${file.name} is too large. Maximum size is 5MB.`);
        return;
      }
      validFiles.push(file);
    });

    return { validFiles, errors };
  }

  /**
   * Create image previews for selected files
   */
  createImagePreviews(files) {
    return files.map(file => ({
      file,
      url: URL.createObjectURL(file),
      name: file.name
    }));
  }

  /**
   * Clean up image preview URLs to free memory
   */
  revokeImagePreviews(previews) {
    previews.forEach(preview => {
      if (preview.url) {
        URL.revokeObjectURL(preview.url);
      }
    });
  }

  /**
   * Prepare images for viewer display
   */
  prepareImagesForViewer(images, baseUrl) {
    return images.map(img => ({
      src: `${baseUrl}${img.path}`,
      alt: img.originalName || 'Image',
      original: img
    }));
  }
}