import React, { useState, useEffect } from 'react';
import './SeekerMyServices.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const SeekerMyServices = ({ user }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [viewingService, setViewingService] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);

  // Real data from APIs
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState({});
  const [userServicePreferences, setUserServicePreferences] = useState([]);
  const [offeredServices, setOfferedServices] = useState([]);

  // Image upload state
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  // Form data for creating/editing service offerings
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: '',
    subcategory_id: '',
    price_type: 'fixed', // fixed, hourly, negotiable
    base_price: '',
    min_price: '',
    max_price: '',
    estimated_duration: '',
    duration_unit: 'hours',
    service_location: 'provider_location', // provider_location, client_location, both, remote, custom
    custom_location: '',
    availability: '',
    skills_required: [],
    is_active: true,
    images: [] // Array to store uploaded image URLs
  });

  // Helper functions
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchCategoriesAndSubcategories();
    fetchUserServicePreferences();
    fetchOfferedServices();
  }, []);

  const fetchCategoriesAndSubcategories = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCategories(data.categories || []);

        // Group subcategories by category
        const groupedSubcategories = {};
        if (data.subcategories) {
          data.subcategories.forEach(sub => {
            if (!groupedSubcategories[sub.category_id]) {
              groupedSubcategories[sub.category_id] = [];
            }
            groupedSubcategories[sub.category_id].push(sub);
          });
        }
        setSubcategories(groupedSubcategories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setError('Failed to load categories. Please refresh the page.');
    }
  };

  const fetchUserServicePreferences = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/service-preferences`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.categories) {
          setUserServicePreferences(data.data.categories);
        }
      }
    } catch (error) {
      console.error('Error fetching user preferences:', error);
    }
  };

  const fetchOfferedServices = async () => {
    try {
      setLoading(true);
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/seeker-services`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Parse JSON fields properly
          const processedServices = (data.data || []).map(service => ({
            ...service,
            skills_required: service.skills_required
              ? (typeof service.skills_required === 'string'
                 ? JSON.parse(service.skills_required)
                 : service.skills_required)
              : [],
            images: service.images
              ? (typeof service.images === 'string'
                 ? JSON.parse(service.images)
                 : service.images)
              : []
          }));
          setOfferedServices(processedServices);
        }
      } else {
        setError('Failed to load your services. Please refresh the page.');
      }
    } catch (error) {
      console.error('Error fetching offered services:', error);
      setError('Failed to load your services. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString();
  };

  const formatPrice = (service) => {
    if (service.price_type === 'negotiable') return 'Negotiable';
    if (service.price_type === 'fixed') return `₱${service.base_price?.toLocaleString()}`;
    if (service.price_type === 'hourly') {
      return `₱${service.min_price?.toLocaleString()} - ₱${service.max_price?.toLocaleString()}/hr`;
    }
    return 'Not specified';
  };

  const getStatusColor = (isActive) => {
    return isActive ? '#10b981' : '#6b7280';
  };

  const handleCreateService = () => {
    setFormData({
      title: '',
      description: '',
      category_id: '',
      subcategory_id: '',
      price_type: 'fixed',
      base_price: '',
      min_price: '',
      max_price: '',
      estimated_duration: '',
      duration_unit: 'hours',
      service_location: 'provider_location',
      custom_location: '',
      availability: '',
      skills_required: [],
      is_active: true,
      images: []
    });
    setEditingService(null);
    setSelectedImages([]);
    setImagePreviewUrls([]);
    setError('');
    setShowCreateForm(true);
  };

  const handleEditService = (service) => {
    setFormData({
      title: service.title,
      description: service.description,
      category_id: service.category_id || '',
      subcategory_id: service.subcategory_id || '',
      price_type: service.price_type,
      base_price: service.base_price || '',
      min_price: service.min_price || '',
      max_price: service.max_price || '',
      estimated_duration: service.estimated_duration || '',
      duration_unit: service.duration_unit || 'hours',
      service_location: service.service_location,
      custom_location: service.custom_location || '',
      availability: service.availability || '',
      skills_required: service.skills_required || [],
      is_active: service.is_active,
      images: service.images || []
    });
    setEditingService(service);
    setSelectedImages([]);
    setImagePreviewUrls([]);
    setError('');
    setShowCreateForm(true);
  };

  const showSuccessMessageWithAnimation = (message) => {
    setSuccessMessage(message);
    setShowSuccessAnimation(true);
    setTimeout(() => {
      setShowSuccessAnimation(false);
      setTimeout(() => {
        setSuccessMessage('');
      }, 300);
    }, 3000);
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      return;
    }

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/seeker-services/${serviceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccessMessageWithAnimation('✅ Service deleted successfully!');
        // Refresh the services list
        fetchOfferedServices();
      } else {
        setError(data.message || 'Failed to delete service');
      }
    } catch (error) {
      console.error('Error deleting service:', error);
      setError('Failed to delete service. Please try again.');
    }
  };

  const handleViewService = (serviceId) => {
    const service = offeredServices.find(s => s.service_id === serviceId);
    if (service) {
      setViewingService(service);
      setShowViewModal(true);
    }
  };

  const handleToggleService = async (serviceId, currentStatus) => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/seeker-services/${serviceId}/toggle`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const newStatus = !currentStatus;
        showSuccessMessageWithAnimation(`✅ Service ${newStatus ? 'activated' : 'deactivated'} successfully!`);
        // Refresh the services list
        fetchOfferedServices();
      } else {
        setError(data.message || 'Failed to toggle service status');
      }
    } catch (error) {
      console.error('Error toggling service:', error);
      setError('Failed to toggle service status. Please try again.');
    }
  };

  // Image handling functions
  const handleImageSelect = (event) => {
    const files = Array.from(event.target.files);
    const maxImages = 5;

    if (selectedImages.length + files.length > maxImages) {
      setError(`You can only upload up to ${maxImages} images`);
      return;
    }

    // Validate file types and sizes
    const validFiles = files.filter(file => {
      const isValidType = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB

      if (!isValidType) {
        setError('Please select only JPEG, PNG, or WebP images');
        return false;
      }
      if (!isValidSize) {
        setError('Each image must be less than 5MB');
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setSelectedImages(prev => [...prev, ...validFiles]);

    // Create preview URLs
    const newPreviewUrls = validFiles.map(file => URL.createObjectURL(file));
    setImagePreviewUrls(prev => [...prev, ...newPreviewUrls]);
    setError('');
  };

  const removeImage = (index) => {
    // Revoke URL to prevent memory leaks
    URL.revokeObjectURL(imagePreviewUrls[index]);

    setSelectedImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async () => {
    if (selectedImages.length === 0) return [];

    setUploadingImages(true);
    const uploadedImageUrls = [];

    try {
      for (const image of selectedImages) {
        const formData = new FormData();
        formData.append('image', image);

        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/seeker-services/upload-image`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            uploadedImageUrls.push(data.imageUrl);
          }
        } else {
          throw new Error('Failed to upload image');
        }
      }
    } catch (error) {
      console.error('Error uploading images:', error);
      setError('Failed to upload images. Please try again.');
      setUploadingImages(false);
      return [];
    }

    setUploadingImages(false);
    return uploadedImageUrls;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // First upload images if any are selected
      const uploadedImageUrls = await uploadImages();

      // Combine existing images with newly uploaded ones
      const allImages = [...(formData.images || []), ...uploadedImageUrls];

      const token = getToken();
      const url = editingService
        ? `${API_BASE_URL}/seeker-services/${editingService.service_id}`
        : `${API_BASE_URL}/seeker-services`;

      const method = editingService ? 'PUT' : 'POST';

      const serviceData = {
        ...formData,
        images: allImages
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(serviceData),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const action = editingService ? 'updated' : 'created';
        showSuccessMessageWithAnimation(`✅ Service ${action} successfully!`);
        setShowCreateForm(false);
        // Clear image states
        setSelectedImages([]);
        setImagePreviewUrls([]);
        // Refresh the services list
        fetchOfferedServices();
      } else {
        setError(data.message || 'Failed to save service');
      }
    } catch (error) {
      console.error('Error submitting service:', error);
      setError('Failed to save service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredServices = () => {
    const filtered = offeredServices
      .filter(service => {
        const matchesSearch =
          service.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          service.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          service.category_name?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesCategory = categoryFilter === 'all' || service.category_name === categoryFilter;

        return matchesSearch && matchesCategory;
      });

    // Sort based on sortBy, but keep deactivated cards in place
    return filtered.sort((a, b) => {
      // Always keep deactivated cards in their original position (by service_id)
      if (!a.is_active && !b.is_active) {
        return a.service_id - b.service_id;
      }
      if (!a.is_active && b.is_active) {
        return 1; // Keep deactivated card after active card
      }
      if (a.is_active && !b.is_active) {
        return -1; // Keep active card before deactivated card
      }

      // For active cards, apply sorting
      if (sortBy === 'latest') {
        return new Date(b.updated_at) - new Date(a.updated_at);
      } else if (sortBy === 'price-high') {
        return (b.base_price || b.max_price || 0) - (a.base_price || a.max_price || 0);
      } else if (sortBy === 'price-low') {
        return (a.base_price || a.min_price || 0) - (b.base_price || b.min_price || 0);
      } else if (sortBy === 'views') {
        return (b.views_count || 0) - (a.views_count || 0);
      }
      // Default: sort by service_id to maintain creation order
      return a.service_id - b.service_id;
    });
  };

  const getFilteredSubcategories = () => {
    if (!formData.category_id) return [];
    return subcategories[formData.category_id] || [];
  };

  return (
    <div className="sk-offered-services-container">
      {/* Header Section */}
      <div className="offered-services-header">
        <div className="header-content">
          <h2>My Offered Services</h2>
          <p>Showcase your skills and offer services to potential clients</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search your services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              {searchTerm && (
                <button
                  className="clear-search-btn"
                  onClick={() => setSearchTerm('')}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="filter-controls">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-dropdown"
            >
              <option value="latest">Recently Updated</option>
              <option value="price-high">Highest Price</option>
              <option value="price-low">Lowest Price</option>
              <option value="views">Most Views</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="filter-dropdown"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat.category_id} value={cat.category_name}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-primary create-service-btn"
            onClick={handleCreateService}
          >
            <span className="btn-icon">➕</span>
            Offer New Service
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Success Animation */}
      {showSuccessAnimation && (
        <div className="success-animation">
          <div className="success-popup">
            <div className="success-icon">{successMessage.split(' ')[0]}</div>
            <div className="success-text">{successMessage.substring(successMessage.indexOf(' ') + 1)}</div>
          </div>
        </div>
      )}


      {/* Content */}
      {filteredServices().length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">💼</div>
          <h3>No Services Offered Yet</h3>
          <p>Start offering your services to connect with potential clients!</p>
          <button
            className="btn btn-primary"
            onClick={handleCreateService}
          >
            Offer Your First Service
          </button>
        </div>
      ) : (
        <div className="services-grid">
          {filteredServices().map((service) => (
            <div key={service.service_id} className={`seeker-service-card ${service.is_active ? 'active' : 'inactive'}`}>
              <div className="seeker-card-header">
                <div className="seeker-header-top">
                  <div className="seeker-status-section">
                    <button
                      type="button"
                      className={`seeker-action-btn seeker-toggle-btn ${service.is_active ? 'active' : 'inactive'}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleService(service.service_id, service.is_active);
                      }}
                      title={service.is_active ? 'Deactivate Service' : 'Activate Service'}
                    >
                      {service.is_active ? 'DEACTIVATE' : 'ACTIVATE'}
                    </button>
                  </div>
                </div>
                <div className="seeker-header-bottom">
                  <h3 className="seeker-service-title">{service.title}</h3>
                </div>
              </div>

              <div className="seeker-card-body">
                <p className="seeker-service-description">
                  {service.description.length > 120
                    ? `${service.description.substring(0, 120)}...`
                    : service.description}
                </p>


                <div className="seeker-service-details">
                  <div className="seeker-detail-item">
                    <div className="seeker-detail-label">CATEGORY</div>
                    <div className="seeker-detail-text">
                      {service.category_name || 'Not specified'}
                    </div>
                  </div>

                  <div className="seeker-detail-item">
                    <div className="seeker-detail-label">SUB CATEGORY</div>
                    <div className="seeker-detail-text">
                      {service.subcategory_name || 'Not specified'}
                    </div>
                  </div>

                  <div className="seeker-detail-item">
                    <div className="seeker-detail-label">LOCATION</div>
                    <div className="seeker-detail-text">
                      {service.service_location === 'provider_location' ? 'My Location' :
                       service.service_location === 'client_location' ? 'Client Location' :
                       service.service_location === 'remote' ? 'Remote' :
                       service.service_location === 'both' ? 'Both Locations' : 'Not specified'}
                    </div>
                  </div>

                  <div className="seeker-detail-item">
                    <div className="seeker-detail-label">PRICE</div>
                    <div className="seeker-detail-text">
                      {formatPrice(service)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="seeker-card-footer">
                <div className="seeker-service-info">
                  <small className="seeker-service-date">
                    Created: {formatDate(service.created_at)}
                  </small>
                  <small className="seeker-service-date">
                    Updated: {formatDate(service.updated_at)}
                  </small>
                </div>

                <div className="seeker-card-actions">
                  <button
                    type="button"
                    className="seeker-action-btn seeker-view-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      handleViewService(service.service_id);
                    }}
                    title="View Service Details"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className="seeker-action-btn seeker-edit-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      handleEditService(service);
                    }}
                    title="Edit Service"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="seeker-action-btn seeker-delete-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      handleDeleteService(service.service_id);
                    }}
                    title="Delete Service"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <div className="seeker-modal-overlay">
          <div className="seeker-modal seeker-service-modal">
            <div className="seeker-modal-header">
              <h3>{editingService ? '✏️ Edit Service Offering' : '➕ Offer New Service'}</h3>
              <button
                className="seeker-modal-close"
                onClick={() => setShowCreateForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="seeker-service-form">
              <div className="seeker-form-main-container">
                <div className="seeker-form-left-column">
                  <h4 className="seeker-section-title">✨ Service Information</h4>

                  <div className="seeker-form-group">
                    <label htmlFor="title">Service Title *</label>
                    <input
                      type="text"
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      placeholder="Enter a clear, descriptive title for your service"
                      required
                    />
                  </div>

                  <div className="seeker-form-group">
                    <label htmlFor="description">Service Description *</label>
                    <textarea
                      id="description"
                      rows="4"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder="Describe your service, what you offer, your experience, and any special qualifications..."
                      required
                    />
                  </div>

                  <div className="seeker-form-row">
                    <div className="seeker-form-group">
                      <label htmlFor="category">Category *</label>
                      <select
                        id="category"
                        value={formData.category_id}
                        onChange={(e) => {
                          setFormData({...formData, category_id: e.target.value, subcategory_id: ''});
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

                    <div className="seeker-form-group">
                      <label htmlFor="subcategory">Service Type *</label>
                      <select
                        id="subcategory"
                        value={formData.subcategory_id}
                        onChange={(e) => setFormData({...formData, subcategory_id: e.target.value})}
                        disabled={!formData.category_id}
                        required
                      >
                        <option value="">Select Service Type</option>
                        {getFilteredSubcategories().map(sub => (
                          <option key={sub.subcategory_id} value={sub.subcategory_id}>
                            {sub.subcategory_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <h4 className="seeker-section-title">💰 Pricing & Duration</h4>

                  <div className="seeker-form-group">
                    <label htmlFor="price_type">Pricing Type</label>
                    <select
                      id="price_type"
                      value={formData.price_type}
                      onChange={(e) => setFormData({...formData, price_type: e.target.value})}
                    >
                      <option value="fixed">Fixed Price</option>
                      <option value="hourly">Hourly Rate</option>
                      <option value="negotiable">Negotiable</option>
                    </select>
                  </div>

                  {formData.price_type !== 'negotiable' && (
                    <>
                      {formData.price_type === 'fixed' ? (
                        <div className="seeker-form-group">
                          <label htmlFor="base_price">Service Price (₱) *</label>
                          <input
                            type="number"
                            id="base_price"
                            value={formData.base_price}
                            onChange={(e) => setFormData({...formData, base_price: e.target.value})}
                            placeholder="Enter your service price"
                            min="0"
                            step="0.01"
                            required
                          />
                        </div>
                      ) : (
                        <div className="seeker-form-row">
                          <div className="seeker-form-group">
                            <label htmlFor="min_price">Minimum Rate (₱/hr) *</label>
                            <input
                              type="number"
                              id="min_price"
                              value={formData.min_price}
                              onChange={(e) => setFormData({...formData, min_price: e.target.value})}
                              placeholder="Minimum hourly rate"
                              min="0"
                              step="0.01"
                              required
                            />
                          </div>
                          <div className="seeker-form-group">
                            <label htmlFor="max_price">Maximum Rate (₱/hr) *</label>
                            <input
                              type="number"
                              id="max_price"
                              value={formData.max_price}
                              onChange={(e) => setFormData({...formData, max_price: e.target.value})}
                              placeholder="Maximum hourly rate"
                              min="0"
                              step="0.01"
                              required
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <div className="seeker-form-row">
                    <div className="seeker-form-group">
                      <label htmlFor="estimated_duration">Estimated Duration</label>
                      <input
                        type="number"
                        id="estimated_duration"
                        value={formData.estimated_duration}
                        onChange={(e) => setFormData({...formData, estimated_duration: e.target.value})}
                        placeholder="Enter duration"
                        min="1"
                        step="1"
                      />
                    </div>
                    <div className="seeker-form-group">
                      <label htmlFor="duration_unit">Unit</label>
                      <select
                        id="duration_unit"
                        value={formData.duration_unit}
                        onChange={(e) => setFormData({...formData, duration_unit: e.target.value})}
                      >
                        <option value="hours">Hours</option>
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                      </select>
                    </div>
                  </div>

                  <h4 className="seeker-section-title">📍 Service Details</h4>

                  <div className="seeker-form-group">
                    <label htmlFor="service_location">Service Location</label>
                    <select
                      id="service_location"
                      value={formData.service_location}
                      onChange={(e) => setFormData({...formData, service_location: e.target.value, custom_location: ''})}
                    >
                      <option value="provider_location">At My Location</option>
                      <option value="client_location">At Client's Location</option>
                      <option value="both">Both Locations Available</option>
                      <option value="remote">Remote/Online</option>
                      <option value="custom">Custom Location</option>
                    </select>
                  </div>

                  {formData.service_location === 'custom' && (
                    <div className="seeker-form-group">
                      <label htmlFor="custom_location">Custom Location Details</label>
                      <input
                        type="text"
                        id="custom_location"
                        value={formData.custom_location}
                        onChange={(e) => setFormData({...formData, custom_location: e.target.value})}
                        placeholder="e.g., Specific venue, outdoor location, etc."
                      />
                    </div>
                  )}

                  <div className="seeker-form-group">
                    <label htmlFor="availability">Availability</label>
                    <textarea
                      id="availability"
                      rows="3"
                      value={formData.availability}
                      onChange={(e) => setFormData({...formData, availability: e.target.value})}
                      placeholder="e.g., Weekends only, Evenings after 6 PM, Monday-Friday 9 AM - 5 PM"
                    />
                  </div>

                  <div className="seeker-form-group">
                    <label className="seeker-checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                      />
                      <span>Make this service active (visible to clients)</span>
                    </label>
                  </div>
                </div>

                <div className="seeker-form-right-column">
                  <div className="seeker-photo-upload-section">
                    <input
                      type="file"
                      id="seeker-images"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleImageSelect}
                      className="seeker-image-upload-input"
                    />
                    <label htmlFor="seeker-images" className="seeker-photo-upload-circle">
                      <div className="seeker-upload-icon">📷</div>
                    </label>
                    <div className="seeker-upload-title">Add Portfolio</div>
                    <div className="seeker-upload-subtitle">
                      PNG, JPG, WebP up to 5MB each (max 5 images)
                    </div>

                    {/* New Images Preview */}
                    {imagePreviewUrls.length > 0 && (
                      <div className="seeker-image-previews">
                        <h5>Selected Images</h5>
                        <div className="seeker-preview-grid">
                          {imagePreviewUrls.map((url, index) => (
                            <div key={index} className="seeker-image-preview-item">
                              <img
                                src={url}
                                alt={`Preview ${index + 1}`}
                                className="seeker-preview-image"
                              />
                              <button
                                type="button"
                                className="seeker-remove-image"
                                onClick={() => removeImage(index)}
                                title="Remove image"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Existing Images (for edit mode) */}
                    {editingService && formData.images && formData.images.length > 0 && (
                      <div className="seeker-existing-images">
                        <h5>Current Images</h5>
                        <div className="seeker-preview-grid">
                          {formData.images.map((imageUrl, index) => (
                            <div key={index} className="seeker-image-preview-item seeker-existing-image-item">
                              <img
                                src={imageUrl}
                                alt={`Current ${index + 1}`}
                                className="seeker-preview-image"
                              />
                              <button
                                type="button"
                                className="seeker-remove-image-btn"
                                onClick={() => {
                                  const newImages = formData.images.filter((_, i) => i !== index);
                                  setFormData({...formData, images: newImages});
                                }}
                                title="Remove image"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {uploadingImages && (
                      <div className="seeker-upload-progress">
                        <div className="seeker-progress-text">Uploading images...</div>
                        <div className="seeker-progress-bar">
                          <div className="seeker-progress-fill"></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="seeker-modal-footer">
                <button
                  type="button"
                  className="seeker-btn seeker-btn-cancel"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="seeker-btn seeker-btn-primary">
                  {editingService ? 'Update Service' : 'Offer Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service View Modal */}
      {showViewModal && viewingService && (
        <div className="seeker-modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="seeker-modal ss-service-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ss-service-detail-header">
              <h2>{viewingService.title}</h2>
              <button
                className="seeker-modal-close"
                onClick={() => setShowViewModal(false)}
                style={{ background: 'rgba(255, 255, 255, 0.2)', border: 'none', color: 'white' }}
              >
                ×
              </button>
            </div>

            <div className="ss-service-detail-content">
              {/* Primary Service Information Section - Full Width */}
              <div className="ss-service-detail-main">
                <div className="ss-detail-section">
                  <h4>💼 Service Information</h4>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Category</span>
                    <span className="ss-detail-field-value">{viewingService.category_name || 'Not specified'}</span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Subcategory</span>
                    <span className="ss-detail-field-value">{viewingService.subcategory_name || 'Not specified'}</span>
                  </div>
                  <div className="ss-detail-field ss-description-field">
                    <span className="ss-detail-field-label">Description</span>
                    <span className="ss-detail-field-value ss-description-value" style={{ textAlign: 'left', wordWrap: 'break-word' }}>{viewingService.description || 'No description'}</span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Price Type</span>
                    <span className="ss-detail-field-value">{viewingService.price_type || 'Not specified'}</span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Price Range</span>
                    <span className="ss-detail-field-value">
                      {viewingService.price_type === 'fixed' && viewingService.base_price
                        ? `₱${parseFloat(viewingService.base_price).toFixed(2)}`
                        : viewingService.min_price && viewingService.max_price
                        ? `₱${parseFloat(viewingService.min_price).toFixed(2)} - ₱${parseFloat(viewingService.max_price).toFixed(2)}`
                        : viewingService.price_type === 'negotiable'
                        ? 'Negotiable'
                        : 'Not specified'
                      }
                    </span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Duration</span>
                    <span className="ss-detail-field-value">
                      {viewingService.estimated_duration
                        ? `${viewingService.estimated_duration} ${viewingService.duration_unit || 'hours'}`
                        : 'Not specified'
                      }
                    </span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Location</span>
                    <span className="ss-detail-field-value">
                      {viewingService.service_location === 'provider_location' ? 'My Location' :
                       viewingService.service_location === 'client_location' ? 'Client Location' :
                       viewingService.service_location === 'remote' ? 'Remote' :
                       viewingService.service_location === 'both' ? 'Both Locations' :
                       viewingService.service_location === 'custom' ? (viewingService.custom_location || 'Custom') :
                       'Not specified'}
                    </span>
                  </div>
                  {viewingService.availability && (
                    <div className="ss-detail-field">
                      <span className="ss-detail-field-label">Availability</span>
                      <span className="ss-detail-field-value">{viewingService.availability}</span>
                    </div>
                  )}
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Created</span>
                    <span className="ss-detail-field-value">{new Date(viewingService.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Last Updated</span>
                    <span className="ss-detail-field-value">{new Date(viewingService.updated_at).toLocaleDateString()}</span>
                  </div>
                  <div className="ss-detail-field" style={{ borderBottom: 'none' }}>
                    <span className="ss-detail-field-label">Status</span>
                    <span className="ss-detail-field-value">
                      <span style={{
                        display: 'inline-block',
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: viewingService.is_active ? '#10b981' : '#ef4444',
                        marginLeft: '8px'
                      }}></span>
                    </span>
                  </div>
                </div>

                {/* Skills Section */}
                {viewingService.skills_required && viewingService.skills_required.length > 0 && (
                  <div className="ss-detail-section">
                    <h4>🛠️ Skills Required</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {viewingService.skills_required.map((skill, index) => (
                        <span key={index} style={{
                          background: '#eff6ff',
                          color: '#1e40af',
                          padding: '6px 12px',
                          borderRadius: '20px',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          border: '1px solid #dbeafe'
                        }}>{skill}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons Section */}
                <div className="seeker-card-actions" style={{ marginTop: '24px', justifyContent: 'center', gap: '12px' }}>
                  <button
                    className="seeker-action-btn seeker-edit-btn ss-edit-btn"
                    onClick={() => {
                      setShowViewModal(false);
                      handleEditService(viewingService);
                    }}
                    title="Edit Service"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className={`seeker-action-btn seeker-toggle-btn ${viewingService.is_active ? 'active' : 'inactive'}`}
                    onClick={() => {
                      handleToggleService(viewingService.service_id, viewingService.is_active);
                      setShowViewModal(false);
                    }}
                    title={viewingService.is_active ? 'Deactivate Service' : 'Activate Service'}
                  >
                    {viewingService.is_active ? 'DEACTIVATE' : 'ACTIVATE'}
                  </button>
                </div>
              </div>

              {/* Images Section - Full Width */}
              <div className="ss-service-detail-sidebar">
                {(() => {
                  try {
                    const images = viewingService.images ?
                      (typeof viewingService.images === 'string' ? JSON.parse(viewingService.images) : viewingService.images) :
                      [];

                    if (Array.isArray(images) && images.length > 0) {
                      return (
                        <div className="ss-service-detail-images">
                          <h4>📷 Images ({images.length})</h4>
                          <div className="ss-detail-images-grid">
                            {images.map((imageUrl, index) => {
                              // Fix image URL to handle both relative and full URLs
                              const imageSrc = imageUrl.startsWith('http') ? imageUrl : `${API_BASE_URL.replace('/api', '')}${imageUrl}`;

                              return (
                                <img
                                  key={index}
                                  src={imageSrc}
                                  alt={`Service ${index + 1}`}
                                  className="ss-detail-image"
                                  onError={(e) => {
                                    console.error(`Failed to load image ${index}:`, imageSrc);
                                    e.target.style.display = 'none';
                                  }}
                                  onLoad={() => {
                                    console.log(`Successfully loaded image ${index}:`, imageSrc);
                                  }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    } else {
                      return (
                        <div className="ss-service-detail-images">
                          <h4>📷 Images</h4>
                          <p style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center' }}>No images uploaded</p>
                        </div>
                      );
                    }
                  } catch (error) {
                    console.error('Error parsing service images:', error);
                    return null;
                  }
                })()}

                {/* Statistics Section - Full Width */}
                <div className="ss-detail-section">
                  <h4>📊 Statistics</h4>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Views</span>
                    <span className="ss-detail-field-value">{viewingService.views_count || 0}</span>
                  </div>
                  <div className="ss-detail-field">
                    <span className="ss-detail-field-label">Inquiries</span>
                    <span className="ss-detail-field-value">{viewingService.inquiries_count || 0}</span>
                  </div>
                  <div className="ss-detail-field" style={{ borderBottom: 'none' }}>
                    <span className="ss-detail-field-label">Bookings</span>
                    <span className="ss-detail-field-value">{viewingService.bookings_count || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SeekerMyServices;