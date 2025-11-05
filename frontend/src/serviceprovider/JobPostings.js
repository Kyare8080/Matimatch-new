import React, { useState, useEffect } from 'react';
import './JobPostings.css';
import { JobPostingsService, JobPostingsUIService, ImageHandlerService } from './JobPostingsService';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function JobPostings() {
  // Initialize OOP services
  const [jobPostingsService] = useState(() => new JobPostingsService());
  const [uiService] = useState(() => new JobPostingsUIService());
  const [imageService] = useState(() => new ImageHandlerService());

  const [jobPosts, setJobPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState(() => uiService.createDefaultFormData());

  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagesToDelete, setImagesToDelete] = useState([]);
  const [subcategoryPricing, setSubcategoryPricing] = useState(null);

  const [successMessage, setSuccessMessage] = useState('');
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [successAction, setSuccessAction] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewingPost, setViewingPost] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [customLocation, setCustomLocation] = useState('');
  const [showCustomLocation, setShowCustomLocation] = useState(false);
  const [showDateTimePicker, setShowDateTimePicker] = useState(false);
  const [tempExpiryDateTime, setTempExpiryDateTime] = useState('');
  const [imageViewer, setImageViewer] = useState({
    isOpen: false,
    images: [],
    currentIndex: 0
  });

  useEffect(() => {
    fetchJobPosts();
    fetchCategories();

    // Set up periodic refresh to check for expired posts every 5 minutes
    const refreshInterval = setInterval(() => {
      fetchJobPosts();
    }, 5 * 60 * 1000); // 5 minutes

    // Cleanup interval on component unmount
    return () => clearInterval(refreshInterval);
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      fetchSubcategories(selectedCategory);
    } else {
      setSubcategories([]);
    }
  }, [selectedCategory]);

  // Auto-load subcategories when editing and both category and subcategory are set
  useEffect(() => {
    if (editingPost && formData.category_id && formData.subcategory_id && subcategories.length === 0) {
      fetchSubcategories(formData.category_id);
    }
  }, [editingPost, formData.category_id, formData.subcategory_id, subcategories.length]);


  const fetchJobPosts = async () => {
    try {
      setLoading(true);
      const posts = await jobPostingsService.fetchJobPosts();
      setJobPosts(posts);
    } catch (error) {
      console.error('Error fetching job posts:', error);
      setJobPosts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      console.log('🔍 Fetching categories...');
      const categories = await jobPostingsService.fetchCategories();
      console.log('📋 Categories fetched successfully:', categories);
      console.log('📊 Number of categories:', categories.length);
      setCategories(categories);
    } catch (error) {
      console.error('❌ Error fetching categories:', error);
      setCategories([]); // Ensure categories is empty on error
    }
  };

  const fetchSubcategories = async (categoryId) => {
    try {
      console.log('🔍 Fetching subcategories for category:', categoryId);
      const subcategories = await jobPostingsService.fetchSubcategories(categoryId);
      console.log('📋 Subcategories fetched:', subcategories);
      console.log('📊 Number of subcategories:', subcategories.length);
      setSubcategories(subcategories);
    } catch (error) {
      console.error('❌ Error fetching subcategories:', error);
      setSubcategories([]);
    }
  };

  const fetchSubcategoryPricing = async (subcategoryId) => {
    try {
      const response = await jobPostingsService.fetchSubcategoryPricing(subcategoryId);
      if (response && response.success && response.data) {
        const pricing = response.data;
        console.log('📊 Fetched subcategory pricing data:', pricing);

        // Store pricing data for budget type selection
        setSubcategoryPricing(pricing);

        // Auto-populate estimated duration from subcategory defaults
        console.log('⏰ Setting estimated duration:', pricing.estimated_duration_hours);
        setFormData(prev => ({
          ...prev,
          estimated_duration: pricing.estimated_duration_hours || '',
          duration_unit: 'hours' // Since estimated_duration_hours is always in hours
        }));

        // Auto-populate based on current budget type
        console.log('💰 Auto-populating based on budget type:', formData.budget_type);
        updateFieldsBasedOnBudgetType(formData.budget_type, pricing);
      }
    } catch (error) {
      console.error('Error fetching subcategory pricing:', error);
    }
  };

  const updateFieldsBasedOnBudgetType = (budgetType, pricing = subcategoryPricing) => {
    if (!pricing) {
      console.log('❌ No pricing data available for budget type update');
      return;
    }

    console.log('🔄 Updating fields for budget type:', budgetType, 'with pricing:', pricing);

    setFormData(prev => {
      const updates = {};
      
      if (budgetType === 'fixed') {
        // For fixed price, use per-service pricing
        updates.base_price = pricing.base_price_per_service || '';
        updates.budget_min = pricing.min_price || '';
        updates.budget_max = pricing.max_price || '';
        console.log('🏷️ Fixed pricing updates:', updates);
      } else if (budgetType === 'hourly') {
        // For hourly rate, use hourly pricing
        updates.base_price = pricing.base_price_hourly || '';
        updates.budget_min = pricing.min_price || '';
        updates.budget_max = pricing.max_price || '';
        console.log('⏰ Hourly pricing updates:', updates);
      }
      
      return { ...prev, ...updates };
    });
  };

  const showSuccessMessageWithAnimation = (message, actionType = '') => {
    uiService.showSuccessMessage(message, actionType, setSuccessMessage, setShowSuccessAnimation, setSuccessAction);
  };

  const handleCreatePost = () => {
    const defaultData = uiService.createDefaultFormData();
    console.log('🆕 Creating new post with defaults:', defaultData);
    setFormData(defaultData);
    setSelectedImages([]);
    setImagePreviews([]);
    setExistingImages([]);
    setImagesToDelete([]);
    setEditingPost(null);
    setValidationErrors({});
    setError('');
    setShowCustomLocation(false);
    setShowDateTimePicker(false);
    setTempExpiryDateTime('');
    setSubcategories([]);
    setSelectedCategory('');
    setSubcategoryPricing(null);
    setShowCreateForm(true);
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);

    if (files.length + selectedImages.length > imageService.maxImages) {
      setError(`You can only upload a maximum of ${imageService.maxImages} images`);
      return;
    }

    // Validate files using service
    const { validFiles, errors } = imageService.validateImageFiles(files);

    if (errors.length > 0) {
      setError(errors[0]); // Show first error
      return;
    }

    if (validFiles.length === 0) return;

    // Create previews using service
    const newPreviews = imageService.createImagePreviews(validFiles);

    setSelectedImages(prev => [...prev, ...validFiles]);
    setImagePreviews(prev => [...prev, ...newPreviews]);
    setError(''); // Clear any previous errors
  };

  const removeImage = (index) => {
    // Revoke the object URL to free memory using service
    imageService.revokeImagePreviews([imagePreviews[index]]);

    setSelectedImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = (index) => {
    const imageToRemove = existingImages[index];
    setImagesToDelete(prev => [...prev, imageToRemove]);
    setExistingImages(prev => prev.filter((_, i) => i !== index));
  };

  const viewExistingImages = (startIndex = 0) => {
    const baseUrl = API_BASE_URL.replace('/api', '');
    const viewerImages = imageService.prepareImagesForViewer(existingImages, baseUrl);
    openImageViewer(viewerImages, startIndex);
  };

  const handleEditPost = (post) => {
    console.log('🔧 DEBUG: Editing post data received:', post);
    console.log('🔧 DEBUG: Available keys:', Object.keys(post));
    console.log('🔧 DEBUG: Category info:', {
      category_id: post.category_id,
      category_name: post.category_name,
      subcategory_id: post.subcategory_id,
      subcategory_name: post.subcategory_name
    });
    console.log('🔧 DEBUG: Time/Date fields:', {
      estimated_duration: post.estimated_duration,
      duration_unit: post.duration_unit,
      base_price: post.base_price,
      service_date: post.service_date,
      service_time: post.service_time,
      expiry_datetime: post.expiry_datetime,
      service_location: post.service_location
    });
    
    // First set the category to enable subcategory loading
    // The category_id might not be directly available, so we need to find it from subcategory
    let categoryId = post.category_id || '';
    
    // If we don't have category_id but we have subcategory_id, find the category
    if (!categoryId && post.subcategory_id) {
      // Try to find the category from existing subcategories or fetch it
      const existingSubcat = subcategories.find(sub => sub.subcategory_id == post.subcategory_id);
      if (existingSubcat) {
        categoryId = existingSubcat.category_id;
      } else {
        // We'll need to fetch all subcategories to find the category
        console.log('🔧 DEBUG: Need to find category for subcategory:', post.subcategory_id);
      }
    }
    
    setSelectedCategory(categoryId);
    
    // Load subcategories for the category if it exists
    if (categoryId) {
      fetchSubcategories(categoryId);
    }
    
    // Use service methods for formatting dates
    
    const formDataToSet = {
      title: post.title || '',
      description: post.description || '',
      category_id: categoryId,
      subcategory_id: post.subcategory_id || '',
      budget_min: post.min_price || '',
      budget_max: post.max_price || '',
      budget_type: post.price_type || 'fixed',
      estimated_duration: post.estimated_duration || '',
      duration_unit: post.duration_unit || 'hours',
      base_price: post.base_price || '',
      service_date: uiService.formatDateForInput(post.service_date),
      service_time: uiService.formatTimeForInput(post.service_time),
      expiry_type: post.expiry_datetime ? 'specific_date' : 'until_changed',
      expiry_datetime: uiService.formatDateTimeForInput(post.expiry_datetime),
      location: post.service_location || 'provider_location',
      custom_location: post.custom_location || '',
      is_active: post.is_active
    };
    
    console.log('🔧 DEBUG: Form data being set:', formDataToSet);
    setFormData(formDataToSet);

    // Set custom location visibility
    setShowCustomLocation(formDataToSet.location === 'custom');

    // Handle existing images using service
    const images = uiService.parseJobImages(post.images);
    setExistingImages(Array.isArray(images) ? images : []);
    
    // Reset new images and deletion list
    setSelectedImages([]);
    setImagePreviews([]);
    setImagesToDelete([]);

    // Reset datetime picker state
    setShowDateTimePicker(false);
    setTempExpiryDateTime('');

    setEditingPost(post);
    setShowCreateForm(true);
  };

  const handleViewPost = (post) => {
    setViewingPost(post);
  };

  const openImageViewer = (images, startIndex = 0) => {
    setImageViewer({
      isOpen: true,
      images: images,
      currentIndex: startIndex
    });
  };

  const closeImageViewer = () => {
    setImageViewer({
      isOpen: false,
      images: [],
      currentIndex: 0
    });
  };

  const nextImage = () => {
    setImageViewer(prev => ({
      ...prev,
      currentIndex: (prev.currentIndex + 1) % prev.images.length
    }));
  };

  const prevImage = () => {
    setImageViewer(prev => ({
      ...prev,
      currentIndex: prev.currentIndex === 0 ? prev.images.length - 1 : prev.currentIndex - 1
    }));
  };

  const handleKeyPress = (e) => {
    if (!imageViewer.isOpen) return;
    
    if (e.key === 'ArrowRight') {
      nextImage();
    } else if (e.key === 'ArrowLeft') {
      prevImage();
    } else if (e.key === 'Escape') {
      closeImageViewer();
    }
  };

  // Add keyboard event listener
  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [imageViewer.isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log('🚀 Form submission started');
    console.log('📝 Current form data:', formData);

    // Clear previous errors
    setError('');
    setValidationErrors({});

    // Validate form using service
    const validation = uiService.validateFormData(formData);
    console.log('✅ Validation result:', validation);
    if (!validation.isValid) {
      console.log('❌ Validation failed:', validation.errors);
      setValidationErrors(validation.errors);
      return;
    }

    // Additional validation for duplicates and business logic
    if (!validateJobPost()) {
      console.log('❌ Additional validation failed');
      return;
    }

    try {
      // Create FormData using service
      const formDataToSubmit = uiService.createFormDataForSubmission(formData, selectedImages, imagesToDelete);

      console.log('📦 Form data being submitted:');
      console.log('- Title:', formData.title);
      console.log('- Category ID:', formData.category_id);
      console.log('- Subcategory ID:', formData.subcategory_id);
      console.log('- Base Price:', formData.base_price);
      console.log('- Service Date:', formData.service_date);
      console.log('- Service Time:', formData.service_time);
      console.log('- Expiry DateTime:', formData.expiry_datetime);
      console.log('- Location:', formData.location);

      let responseData;
      if (editingPost) {
        console.log('🔄 Updating existing post...');
        responseData = await jobPostingsService.updateJobPost(editingPost.listing_id, formDataToSubmit);
      } else {
        console.log('➕ Creating new post...');
        responseData = await jobPostingsService.createJobPost(formDataToSubmit);
      }

      console.log('✅ Server response:', responseData);

      showSuccessMessageWithAnimation(
        editingPost ? '✅ Job Post Updated Successfully!' : '✅ Successfully Created a Job Post!'
      );
      setShowCreateForm(false);
      setSelectedImages([]);
      setImagePreviews([]);
      fetchJobPosts();
    } catch (error) {
      console.error('❌ Form submission error:', error);
      setError('Failed to save job post: ' + error.message);
    }
  };

  const confirmDeletePost = async () => {
    if (!deleteConfirmation) return;

    try {
      await jobPostingsService.deleteJobPost(deleteConfirmation.listing_id);
      showSuccessMessageWithAnimation('✅ Job post deleted successfully!');
      setDeleteConfirmation(null);
      fetchJobPosts();
    } catch (error) {
      setError('Failed to delete job post: ' + error.message);
      setDeleteConfirmation(null);
    }
  };

  const handleToggleActive = async (post) => {
    try {
      await jobPostingsService.toggleJobPostStatus(post.listing_id);
      const action = post.is_active ? 'Deactivated' : 'Activated';
      const actionType = post.is_active ? 'deactivated' : 'activated';
      const icon = post.is_active ? '🔽' : '✅';
      showSuccessMessageWithAnimation(`${icon} "${post.title}" ${action}`, actionType);
      fetchJobPosts();
    } catch (error) {
      setError('Failed to toggle job post status: ' + error.message);
    }
  };

  // Use UI service methods for formatting
  const formatDate = (dateString) => uiService.formatDate(dateString);
  const formatBudget = (min, max, type) => uiService.formatBudget(min, max, type);
  const getUrgencyColor = (urgency) => uiService.getUrgencyColor(urgency);

  // Filter and sort job posts based on all criteria
  const filteredJobPosts = () => {
    let filtered = jobPosts.filter(post => {
      // Search filter
      const matchesSearch = !searchTerm || (
        post.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.category_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.subcategory_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      // Category filter
      const matchesCategory = categoryFilter === 'all' || post.category_name === categoryFilter;

      // Status filter
      const matchesStatus = statusFilter === 'all' ||
        (statusFilter === 'active' && post.is_active) ||
        (statusFilter === 'inactive' && !post.is_active);

      return matchesSearch && matchesCategory && matchesStatus;
    });

    // Default sorting by latest
    filtered.sort((a, b) => {
      return new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at);
    });

    return filtered;
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  // Validation functions
  const validateJobPost = () => {
    const errors = {};

    // Check for duplicate job title
    const duplicateTitle = jobPosts.find(post =>
      post.title.toLowerCase() === formData.title.toLowerCase() &&
      (!editingPost || post.listing_id !== editingPost.listing_id)
    );
    if (duplicateTitle) {
      errors.title = 'A job post with this title already exists. Please use a different title.';
    }

    // Validate service date and time vs expiry date and time (only if specific date is chosen)
    if (formData.service_date && formData.expiry_type === 'specific_date' && formData.expiry_datetime) {
      const serviceDateTime = new Date(`${formData.service_date}T${formData.service_time || '00:00'}`);
      const expiryDateTime = new Date(formData.expiry_datetime);

      if (expiryDateTime <= serviceDateTime) {
        errors.expiry_datetime = 'Post expiry date must be after the service date and time.';
      }
    }

    // Validate custom location
    if (formData.location === 'custom' && !formData.custom_location.trim()) {
      errors.custom_location = 'Please specify the custom location.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  return (
    <div className="job-postings">
      <div className="job-postings-header">
        <div className="header-content">
          <h2>My Job Postings</h2>
          <p>Create and manage job opportunities for service seekers</p>
        </div>
        
        <div className="header-actions">
          <div className="sp-search-container">
            <input
              type="text"
              placeholder="Search services by title or description..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="sp-search-input"
              onKeyPress={(e) => e.key === 'Enter' && handleSearchChange(e)}
            />
            <button
              className="sp-search-btn"
              onClick={() => {}}
              title="Search"
            >
              Search
            </button>
          </div>

          <div className="filter-controls">
            <div className="filter-dropdowns">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="filter-dropdown"
                disabled={loading}
              >
                <option value="all">
                  {loading ? 'Loading Categories...' : 'All Categories'}
                </option>
                {categories.length === 0 && !loading ? (
                  <option value="" disabled>No categories available</option>
                ) : (
                  categories.map(category => (
                    <option key={category.category_id} value={category.category_name}>
                      {category.category_name}
                    </option>
                  ))
                )}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="filter-dropdown"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <button
            className="btn btn-primary create-post-btn"
            onClick={handleCreatePost}
          >
            <span className="btn-icon">➕</span>
            Create New Job Post
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Success Animation */}
      {showSuccessAnimation && (
        <div className="success-animation">
          <div className={`success-popup ${successAction}`}>
            <div className="success-icon">{successMessage.split(' ')[0]}</div>
            <div className="success-text">{successMessage.substring(successMessage.indexOf(' ') + 1)}</div>
          </div>
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <div className="modal-overlay">
          <div className="modal job-post-modal">
            <div className="modal-header">
              <h3>{editingPost ? '✏️ Edit Job Post' : '➕ Create New Job Post'}</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateForm(false)}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="job-post-form">
              <div className="form-main-container">
                <div className="form-left-column">
                  <h4 className="section-title" data-section="basic">Basic Information</h4>
                  
                  <div className="form-group-horizontal">
                    <label htmlFor="title">Job Title *</label>
                    <input
                      type="text"
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      placeholder="Enter a clear, descriptive job title"
                      className={validationErrors.title ? 'error' : ''}
                      required
                    />
                    {validationErrors.title && (
                      <div className="error-text">{validationErrors.title}</div>
                    )}
                  </div>

                  <div className="form-group-horizontal">
                    <label htmlFor="description">Job Description *</label>
                    <textarea
                      id="description"
                      rows="6"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder="Provide a detailed description of the job including requirements, expectations, deliverables, and any specific instructions..."
                      required
                    />
                  </div>

                  <div className="form-row-horizontal">
                    <div className="form-group-half">
                      <label htmlFor="category">Category *</label>
                      <select
                        id="category"
                        value={formData.category_id}
                        onChange={(e) => {
                          const categoryId = e.target.value;
                          console.log('🔄 Category changed to:', categoryId);
                          setFormData({...formData, category_id: categoryId, subcategory_id: ''});
                          setSelectedCategory(categoryId);
                          setSubcategories([]); // Clear subcategories first
                          if (categoryId) {
                            fetchSubcategories(categoryId);
                          }
                        }}
                        required
                      >
                        <option value="">Select Category</option>
                        {categories.map(cat => (
                          <option key={cat.category_id} value={cat.category_id}>
                            {cat.category_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group-half">
                      <label htmlFor="subcategory">Subcategory *</label>
                      <select
                        id="subcategory"
                        value={formData.subcategory_id}
                        onChange={(e) => {
                          const subcategoryId = e.target.value;
                          console.log('🔄 Subcategory changed to:', subcategoryId);
                          setFormData({...formData, subcategory_id: subcategoryId});
                          if (subcategoryId) {
                            fetchSubcategoryPricing(subcategoryId);
                          }
                        }}
                        disabled={!formData.category_id}
                        required
                      >
                        <option value="">Select Subcategory</option>
                        {subcategories.map(sub => (
                          <option key={sub.subcategory_id} value={sub.subcategory_id}>
                            {sub.subcategory_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <h4 className="section-title" data-section="budget">Budget & Pricing</h4>
                  {subcategoryPricing && (
                    <div className="auto-fill-hint">
                      💡 Fields below are auto-filled based on your subcategory but can be edited
                    </div>
                  )}
                  
                  <div className="form-row-horizontal">
                    <div className="form-group-third">
                      <label htmlFor="budget_type">Budget Type</label>
                      <select
                        id="budget_type"
                        value={formData.budget_type}
                        onChange={(e) => {
                          const budgetType = e.target.value;
                          setFormData({...formData, budget_type: budgetType});
                          // Auto-populate fields based on budget type
                          updateFieldsBasedOnBudgetType(budgetType);
                        }}
                      >
                        <option value="fixed">Fixed Price</option>
                        <option value="hourly">Hourly Rate</option>
                        <option value="negotiable">Negotiable</option>
                      </select>
                    </div>

                    {formData.budget_type !== 'negotiable' && (
                      <>
                        <div className="form-group-third">
                          <label htmlFor="budget_min">
                            Minimum Budget (₱)
                            {formData.budget_type === 'hourly' && ' /hour'}
                          </label>
                          <input
                            type="number"
                            id="budget_min"
                            value={formData.budget_min}
                            onChange={(e) => setFormData({...formData, budget_min: e.target.value})}
                            placeholder={
                              subcategoryPricing 
                                ? "Auto-filled (editable)" 
                                : "Enter minimum budget"
                            }
                            min="0"
                            step="0.01"
                          />
                        </div>

                        <div className="form-group-third">
                          <label htmlFor="budget_max">
                            Maximum Budget (₱)
                            {formData.budget_type === 'hourly' && ' /hour'}
                          </label>
                          <input
                            type="number"
                            id="budget_max"
                            value={formData.budget_max}
                            onChange={(e) => setFormData({...formData, budget_max: e.target.value})}
                            placeholder={
                              subcategoryPricing 
                                ? "Auto-filled (editable)" 
                                : "Enter maximum budget"
                            }
                            min="0"
                            step="0.01"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="form-row-horizontal">
                    <div className="form-group-third">
                      <label htmlFor="estimated_duration">Estimated Duration</label>
                      <div className="duration-input-group">
                        <input
                          type="number"
                          id="estimated_duration"
                          value={formData.estimated_duration || ''}
                          onChange={(e) => setFormData({...formData, estimated_duration: e.target.value})}
                          placeholder={
                            subcategoryPricing 
                              ? "Auto-filled (editable)" 
                              : "Enter duration"
                          }
                          min="1"
                          step="1"
                        />
                        <select
                          value={formData.duration_unit}
                          onChange={(e) => setFormData({...formData, duration_unit: e.target.value})}
                          className="duration-unit-select"
                        >
                          <option value="hours">Hours</option>
                          <option value="days">Days</option>
                          <option value="weeks">Weeks</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-group-third">
                      <label htmlFor="base_price">Base Price (₱)</label>
                      <input
                        type="number"
                        id="base_price"
                        value={formData.base_price || ''}
                        onChange={(e) => setFormData({...formData, base_price: e.target.value})}
                        placeholder={
                          subcategoryPricing 
                            ? "Auto-filled (editable)" 
                            : "Auto-filled from category"
                        }
                        min="0"
                        step="0.01"
                      />
                    </div>

                    <div className="form-group-third">
                      <label htmlFor="service_date">Service Date Needed</label>
                      <input
                        type="date"
                        id="service_date"
                        value={formData.service_date || ''}
                        onChange={(e) => setFormData({...formData, service_date: e.target.value})}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                  </div>

                  <div className="form-row-horizontal">
                    <div className="form-group-half">
                      <label htmlFor="service_time">Service Time Needed</label>
                      <input
                        type="time"
                        id="service_time"
                        value={formData.service_time || ''}
                        onChange={(e) => setFormData({...formData, service_time: e.target.value})}
                      />
                    </div>

                    <div className="form-group-half">
                      <label htmlFor="expiry_selector">Post Expires On</label>
                      <div className="unified-expiry-selector">
                        <select
                          id="expiry_selector"
                          value={formData.expiry_type === 'until_changed' ? 'until_changed' : 'specific_date'}
                          onChange={(e) => {
                            const selectedValue = e.target.value;
                            if (selectedValue === 'until_changed') {
                              setFormData({
                                ...formData,
                                expiry_type: 'until_changed',
                                expiry_datetime: ''
                              });
                              setShowDateTimePicker(false);
                            } else {
                              setFormData({
                                ...formData,
                                expiry_type: 'specific_date'
                              });
                              setTempExpiryDateTime(formData.expiry_datetime || '');
                              setShowDateTimePicker(true);
                            }
                          }}
                          className="unified-expiry-dropdown"
                        >
                          <option value="specific_date">
                            {formData.expiry_datetime ?
                              `Expires: ${new Date(formData.expiry_datetime).toLocaleString()}` :
                              'Set Specific Date & Time'}
                          </option>
                          <option value="until_changed">Until I Change It</option>
                        </select>

                      </div>

                      {/* DateTime Picker Modal */}
                      {showDateTimePicker && (
                        <div className="datetime-picker-overlay">
                          <div className="datetime-picker-modal">
                            <div className="datetime-picker-header">
                              <h4>📅 Set Expiry Date & Time</h4>
                              <button
                                type="button"
                                className="close-picker-btn"
                                onClick={() => setShowDateTimePicker(false)}
                              >
                                ✕
                              </button>
                            </div>

                            <div className="datetime-picker-content">
                              <div className="datetime-input-group">
                                <label htmlFor="temp_expiry_datetime">Choose when this job post should expire:</label>
                                <input
                                  type="datetime-local"
                                  id="temp_expiry_datetime"
                                  value={tempExpiryDateTime}
                                  onChange={(e) => setTempExpiryDateTime(e.target.value)}
                                  min={new Date().toISOString().slice(0, 16)}
                                  className={`datetime-input ${validationErrors.expiry_datetime ? 'error' : ''}`}
                                />
                                <div className="datetime-helper">
                                  💡 The job post will automatically be hidden from seekers after this date/time
                                </div>
                              </div>
                            </div>

                            <div className="datetime-picker-actions">
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => {
                                  setShowDateTimePicker(false);
                                  setTempExpiryDateTime('');
                                }}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary set-datetime-btn"
                                onClick={() => {
                                  if (tempExpiryDateTime) {
                                    setFormData({
                                      ...formData,
                                      expiry_datetime: tempExpiryDateTime
                                    });
                                    setShowDateTimePicker(false);
                                  }
                                }}
                                disabled={!tempExpiryDateTime}
                              >
                                ✅ Set Expiry Time
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {validationErrors.expiry_datetime && (
                        <div className="error-text">{validationErrors.expiry_datetime}</div>
                      )}
                    </div>
                  </div>

                  <h4 className="section-title" data-section="details">Service Details</h4>
                  
                  <div className="form-group-horizontal">
                    <label htmlFor="location">Service Location</label>
                    <select
                      id="location"
                      value={formData.location}
                      onChange={(e) => {
                        setFormData({...formData, location: e.target.value, custom_location: ''});
                        setShowCustomLocation(e.target.value === 'custom');
                      }}
                      className={validationErrors.location ? 'error' : ''}
                    >
                      <option value="">Select Service Location</option>
                      <option value="provider_location">My Location (Default for Home Services)</option>
                      <option value="client_location">Client's Location</option>
                      <option value="both">Both (Client & Provider Location)</option>
                      <option value="remote">Remote/Online</option>
                      <option value="custom">Custom Location (Specify below)</option>
                    </select>
                    {validationErrors.location && (
                      <div className="error-text">{validationErrors.location}</div>
                    )}
                  </div>

                  {(showCustomLocation || formData.location === 'custom') && (
                    <div className="form-group-horizontal">
                      <label htmlFor="custom_location">Custom Location Details</label>
                      <input
                        type="text"
                        id="custom_location"
                        value={formData.custom_location}
                        onChange={(e) => setFormData({...formData, custom_location: e.target.value})}
                        placeholder="e.g., Storage facility, Open lot, Specific address, etc."
                        className={validationErrors.custom_location ? 'error' : ''}
                      />
                      {validationErrors.custom_location && (
                        <div className="error-text">{validationErrors.custom_location}</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="form-right-column">
                  <div className="photo-upload-section">
                    <input
                      type="file"
                      id="images"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleImageSelect}
                      className="image-upload-input"
                    />
                    <label htmlFor="images" className="photo-upload-circle">
                      <div className="upload-icon">📷</div>
                    </label>
                    <div className="upload-text-below">Add Photo</div>
                    <div className="upload-description">Upload a photo of the job (optional)</div>
                    <div className="upload-subtitle">
                      PNG, JPG, WebP up to 5MB each (max 5 images)
                    </div>

                    {/* Existing Images (for edit mode) */}
                    {editingPost && existingImages.length > 0 && (
                      <div className="existing-images">
                        <h5>Current Images</h5>
                        <div className="preview-grid">
                          {existingImages.map((image, index) => {
                            const baseUrl = API_BASE_URL.replace('/api', '');
                            const imageSrc = `${baseUrl}${image.path}`;
                            return (
                              <div key={`existing-${index}`} className="image-preview-item existing-image-item">
                                <img 
                                  src={imageSrc}
                                  alt={image.originalName || `Existing Image ${index + 1}`}
                                  className="preview-image"
                                  onClick={() => viewExistingImages(index)}
                                  title="Click to view full size"
                                />
                                <button
                                  type="button"
                                  className="remove-image-btn"
                                  onClick={() => removeExistingImage(index)}
                                  title="Remove image"
                                >
                                  ✕
                                </button>
                                <button
                                  type="button"
                                  className="view-image-btn"
                                  onClick={() => viewExistingImages(index)}
                                  title="View full size"
                                >
                                  👁️
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* New Images (for both create and edit) */}
                    {imagePreviews.length > 0 && (
                      <div className="image-previews">
                        <h5>{editingPost ? 'New Images to Add' : 'Selected Images'}</h5>
                        <div className="preview-grid">
                          {imagePreviews.map((preview, index) => (
                            <div key={`new-${index}`} className="image-preview-item">
                              <img 
                                src={preview.url} 
                                alt={`Preview ${index + 1}`}
                                className="preview-image"
                              />
                              <button
                                type="button"
                                className="remove-image-btn"
                                onClick={() => removeImage(index)}
                                title="Remove image"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPost ? 'Update Job Post' : 'Create Job Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Job Detail View Modal */}
      {viewingPost && (
        <div className="modal-overlay">
          <div className="modal job-detail-modal">
            <div className="job-detail-header">
              <div className="header-content">
                <h2>{viewingPost.title}</h2>
              </div>
              <button
                className="modal-close"
                onClick={() => setViewingPost(null)}
                style={{ background: 'rgba(255, 255, 255, 0.2)', border: 'none', color: 'white' }}
              >
                ×
              </button>
            </div>
            
            <div className="job-detail-content">
              {/* Primary Job Information Section - Full Width */}
              <div className="job-detail-main">
                <div className="detail-section">
                  <h4>📝 Job Information</h4>
                  <div className="detail-field">
                    <span className="detail-field-label">Category</span>
                    <span className="detail-field-value">{viewingPost.category_name || 'Not specified'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Subcategory</span>
                    <span className="detail-field-value">{viewingPost.subcategory_name || 'Not specified'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Description</span>
                    <span className="detail-field-value" style={{ textAlign: 'left', wordWrap: 'break-word' }}>{viewingPost.description || 'No description'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Budget Type</span>
                    <span className="detail-field-value">{viewingPost.budget_type || viewingPost.price_type || 'Not specified'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Budget Range</span>
                    <span className="detail-field-value">
                      {viewingPost.budget_min && viewingPost.budget_max
                        ? `₱${viewingPost.budget_min} - ₱${viewingPost.budget_max}`
                        : viewingPost.min_price && viewingPost.max_price
                        ? `₱${viewingPost.min_price} - ₱${viewingPost.max_price}`
                        : 'Not specified'
                      }
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Duration</span>
                    <span className="detail-field-value">
                      {viewingPost.estimated_duration
                        ? `${viewingPost.estimated_duration} ${viewingPost.duration_unit || 'hours'}`
                        : 'Not specified'
                      }
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Service Date</span>
                    <span className="detail-field-value">
                      {viewingPost.service_date ? formatDate(viewingPost.service_date) : 'Not specified'}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Location</span>
                    <span className="detail-field-value">
                      {viewingPost.service_location === 'provider_location' ? 'My Location' :
                       viewingPost.service_location === 'client_location' ? 'Client Location' :
                       viewingPost.service_location === 'remote' ? 'Remote' :
                       viewingPost.service_location === 'both' ? 'Both Locations' :
                       viewingPost.location || 'Not specified'}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Created</span>
                    <span className="detail-field-value">{formatDate(viewingPost.created_at)}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Expiry</span>
                    <span className="detail-field-value">{viewingPost.expiry_datetime ? formatDate(viewingPost.expiry_datetime) : 'No expiry set'}</span>
                  </div>
                  <div className="detail-field" style={{ borderBottom: 'none' }}>
                    <span className="detail-field-label">Status</span>
                    <span className="detail-field-value">
                      <span style={{
                        display: 'inline-block',
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: viewingPost.is_active ? '#10b981' : '#ef4444',
                        marginLeft: '8px'
                      }}></span>
                    </span>
                  </div>
                </div>

                {/* Action Buttons Section */}
                <div className="card-actions" style={{ marginTop: '24px', justifyContent: 'center', gap: '12px' }}>
                  <button
                    className="action-btn edit-btn"
                    onClick={() => {
                      setViewingPost(null);
                      handleEditPost(viewingPost);
                    }}
                    title="Edit Job Post"
                  >
                    Edit
                  </button>

                  <button
                    className={`action-btn toggle-btn ${viewingPost.is_active ? 'active' : 'inactive'}`}
                    onClick={() => {
                      handleToggleActive(viewingPost);
                      setViewingPost(null);
                    }}
                    title={viewingPost.is_active ? 'Deactivate Post' : 'Activate Post'}
                  >
                    {viewingPost.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>

              {/* Images Section - Full Width */}
              <div className="job-detail-sidebar">
                {(() => {
                  try {
                    console.log('🖼️ Debug: Raw viewingPost.images:', viewingPost.images);
                    const images = viewingPost.images ?
                      (typeof viewingPost.images === 'string' ? JSON.parse(viewingPost.images) : viewingPost.images) :
                      [];

                    console.log('🖼️ Debug: Parsed images array:', images);
                    console.log('🖼️ Debug: Is array and has length:', Array.isArray(images), images.length);

                    if (Array.isArray(images) && images.length > 0) {
                      console.log('🖼️ Debug: Rendering images in detail modal');
                      return (
                        <div className="job-detail-images">
                          <h4>📷 Images ({images.length})</h4>
                          <div className="detail-images-grid">
                            {images.map((image, index) => {
                              const baseUrl = API_BASE_URL.replace('/api', '');
                              const imageSrc = `${baseUrl}${image.path}`;
                              console.log(`🖼️ Debug: Image ${index}:`, imageSrc);

                              const viewerImages = images.map(img => ({
                                src: `${baseUrl}${img.path}`,
                                alt: img.originalName || `Image`,
                                original: img
                              }));

                              return (
                                <img
                                  key={index}
                                  src={imageSrc}
                                  alt={image.originalName || `Image ${index + 1}`}
                                  className="detail-image"
                                  onClick={() => openImageViewer(viewerImages, index)}
                                  onError={(e) => {
                                    console.error(`🖼️ Debug: Failed to load image ${index}:`, imageSrc);
                                    e.target.style.display = 'none';
                                  }}
                                  onLoad={() => {
                                    console.log(`🖼️ Debug: Successfully loaded image ${index}:`, imageSrc);
                                  }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    } else {
                      console.log('🖼️ Debug: No images to display');
                      return (
                        <div className="job-detail-images">
                          <h4>📷 Images</h4>
                          <p style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center' }}>No images uploaded</p>
                        </div>
                      );
                    }
                  } catch (error) {
                    console.error('🖼️ Debug: Error parsing job images:', error);
                    return null;
                  }
                })()}

                {/* Statistics Section - Full Width */}
                <div className="detail-section">
                  <h4>📊 Statistics</h4>
                  <div className="detail-field">
                    <span className="detail-field-label">Views</span>
                    <span className="detail-field-value">{viewingPost.views_count || 0} views</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Inquiries</span>
                    <span className="detail-field-value">{viewingPost.inquiries_count || 0} inquiries</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmation && (
        <div className="modal-overlay">
          <div className="modal confirmation-modal">
            <div className="modal-header">
              <h3>🗑️ Delete Job Post</h3>
            </div>
            
            <div className="modal-body">
              <p className="confirmation-message">
                Are you sure you want to delete this job post?
              </p>
              <div className="job-preview">
                <h4>"{deleteConfirmation.title}"</h4>
                <p>{deleteConfirmation.description.substring(0, 100)}...</p>
              </div>
              <p className="warning-text">
                ⚠️ This action cannot be undone.
              </p>
            </div>

            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => setDeleteConfirmation(null)}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-danger"
                onClick={confirmDeletePost}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Job Posts Grid */}
      <div className="job-posts-grid">
        {loading ? (
          <div className="loading-spinner">Loading job posts...</div>
        ) : jobPosts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h3>No Job Posts Yet</h3>
            <p>Create your first job post to start finding service seekers!</p>
            <button 
              className="btn btn-primary"
              onClick={handleCreatePost}
            >
              Create Your First Job Post
            </button>
          </div>
        ) : filteredJobPosts().length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <h3>No Results Found</h3>
            <p>No job posts match your search for "{searchTerm}"</p>
            <button 
              className="btn btn-secondary"
              onClick={clearSearch}
            >
              Clear Search
            </button>
          </div>
        ) : (
          filteredJobPosts().map((post) => (
            <div 
              key={post.listing_id} 
              className={`job-post-card ${post.is_active ? 'active' : 'inactive'}`}
            >
              <div className="card-header">
                <div className="header-top">
                  <div className="status-section">
                    <button
                      type="button"
                      className={`action-btn toggle-btn ${post.is_active ? 'active' : 'inactive'}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleActive(post);
                      }}
                      title={post.is_active ? 'Deactivate Post' : 'Activate Post'}
                    >
                      {post.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
                <div className="header-bottom">
                  <h3 className="job-title">{post.title}</h3>
                </div>
              </div>

              <div className="card-body">
                <p className="job-description">{post.description}</p>
                
{(() => {
                  try {
                    const images = post.images ? 
                      (typeof post.images === 'string' ? JSON.parse(post.images) : post.images) : 
                      [];
                    
                    if (Array.isArray(images) && images.length > 0) {
                      return (
                        <div className="job-images">
                          <div className="images-grid">
                            {images.slice(0, 3).map((image, index) => (
                              <img 
                                key={index}
                                src={`${API_BASE_URL}${image.path}`}
                                alt={image.originalName || `Image ${index + 1}`}
                                className="job-image"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ))}
                            {images.length > 3 && (
                              <div className="image-count-overlay">
                                +{images.length - 3} more
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  } catch (error) {
                    console.error('Error parsing job images:', error);
                    return null;
                  }
                })()}
                
                <div className="job-details">
                  <div className="detail-item">
                    <div className="detail-label">Category</div>
                    <div className="detail-text">
                      {post.category_name || 'Not specified'}
                    </div>
                  </div>

                  <div className="detail-item">
                    <div className="detail-label">Sub Category</div>
                    <div className="detail-text">
                      {post.subcategory_name || 'Not specified'}
                    </div>
                  </div>

                  <div className="detail-item">
                    <div className="detail-label">Location</div>
                    <div className="detail-text">
                      {post.service_location === 'provider_location' ? 'My Location' :
                       post.service_location === 'client_location' ? 'Client Location' :
                       post.service_location === 'remote' ? 'Remote' :
                       post.service_location === 'both' ? 'Both Locations' : 'Not specified'}
                    </div>
                  </div>

                  <div className="detail-item">
                    <div className="detail-label">Price</div>
                    <div className="detail-text">
                      {formatBudget(post.min_price, post.max_price, post.price_type)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="card-footer">
                <div className="post-info">
                  <small className="post-date">
                    Created: {formatDate(post.created_at)}
                  </small>
                  <small className="expiry-date">
                    Updated: {formatDate(post.updated_at)}
                  </small>
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    className="action-btn view-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleViewPost(post);
                    }}
                    title="View Job Details"
                  >
                    View
                  </button>

                  <button
                    type="button"
                    className="action-btn edit-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleEditPost(post);
                    }}
                    title="Edit Job Post"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="action-btn delete-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDeleteConfirmation(post);
                    }}
                    title="Delete Job Post"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Image Viewer Modal */}
      {imageViewer.isOpen && (
        <div className="image-viewer-overlay">
          <div className="image-viewer-container">
            <button 
              className="image-viewer-close"
              onClick={closeImageViewer}
              title="Close (Esc)"
            >
              ✕
            </button>
            
            {imageViewer.images.length > 1 && (
              <>
                <button 
                  className="image-viewer-nav image-viewer-prev"
                  onClick={prevImage}
                  title="Previous (←)"
                >
                  ‹
                </button>
                <button 
                  className="image-viewer-nav image-viewer-next"
                  onClick={nextImage}
                  title="Next (→)"
                >
                  ›
                </button>
              </>
            )}
            
            <div className="image-viewer-content">
              <img 
                src={imageViewer.images[imageViewer.currentIndex]?.src}
                alt={imageViewer.images[imageViewer.currentIndex]?.alt}
                className="image-viewer-image"
              />
              
              {imageViewer.images.length > 1 && (
                <div className="image-viewer-counter">
                  {imageViewer.currentIndex + 1} / {imageViewer.images.length}
                </div>
              )}
              
              <div className="image-viewer-info">
                <p className="image-name">
                  {imageViewer.images[imageViewer.currentIndex]?.alt || `Image ${imageViewer.currentIndex + 1}`}
                </p>
              </div>
            </div>
            
            {imageViewer.images.length > 1 && (
              <div className="image-viewer-thumbnails">
                {imageViewer.images.map((image, index) => (
                  <img 
                    key={index}
                    src={image.src}
                    alt={image.alt}
                    className={`image-viewer-thumbnail ${index === imageViewer.currentIndex ? 'active' : ''}`}
                    onClick={() => setImageViewer(prev => ({ ...prev, currentIndex: index }))}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}