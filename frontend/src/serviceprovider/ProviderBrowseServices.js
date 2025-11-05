import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProviderBrowseServices.css';
import BaseApiService from '../components/BaseApiService.js';
import MessagingService from '../components/MessagingService.js';
import favoritesManager from '../services/FavoritesManager.js';

const ProviderBrowseServices = () => {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [subcategoryFilter, setSubcategoryFilter] = useState('');
  const [priceTypeFilter, setPriceTypeFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [favorites, setFavorites] = useState(new Set());

  // Notification states
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [notificationTitle, setNotificationTitle] = useState('');

  const navigate = useNavigate();
  const apiService = new BaseApiService();
  const messagingService = new MessagingService();

  // Get the base URL for images (without /api suffix)
  const getImageBaseURL = () => {
    const apiBase = apiService.baseURL; // http://localhost:5000/api
    return apiBase.replace('/api', ''); // http://localhost:5000
  };

  // Fetch categories for filter
  const fetchCategories = async () => {
    try {
      const response = await apiService.get('/categories');
      setCategories(response.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Fetch seeker services
  const fetchSeekerServices = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching seeker services...');
      console.log('🔎 Search term:', searchTerm);

      const params = {
        page: 1,
        limit: 50
      };

      if (searchTerm && searchTerm.trim() !== '') {
        params.search = searchTerm.trim();
        console.log('📝 Adding search param:', params.search);
      }
      if (categoryFilter) params.category = categoryFilter;
      if (subcategoryFilter) params.subcategory = subcategoryFilter;
      if (priceTypeFilter) params.price_type = priceTypeFilter;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;
      if (sortBy) params.sort = sortBy;

      console.log('📤 Request params:', params);
      const response = await apiService.get('/seeker-services/browse', params);
      console.log('📋 Services fetched successfully:', response);
      console.log('📊 Number of results:', response.data?.length || 0);

      let filteredServices = response.data || [];

      // Client-side sorting if needed
      if (sortBy === 'price_low') {
        filteredServices.sort((a, b) => {
          const priceA = a.base_price || a.min_price || 0;
          const priceB = b.base_price || b.min_price || 0;
          return priceA - priceB;
        });
      } else if (sortBy === 'price_high') {
        filteredServices.sort((a, b) => {
          const priceA = a.base_price || a.max_price || 0;
          const priceB = b.base_price || b.max_price || 0;
          return priceB - priceA;
        });
      } else if (sortBy === 'newest') {
        filteredServices.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }

      setServices(filteredServices);
    } catch (error) {
      console.error('❌ Error fetching services:', error);
      setError('Failed to load services. Please try again.');
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  // Load favorites
  const loadFavorites = async () => {
    try {
      const allFavorites = await favoritesManager.getAllFavorites();
      const favoriteIds = new Set(allFavorites.map(fav => fav.listing_id));
      setFavorites(favoriteIds);
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchSeekerServices();
    loadFavorites();
  }, []);


  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchSeekerServices();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, categoryFilter, subcategoryFilter, priceTypeFilter, minPrice, maxPrice, sortBy]);

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setSubcategoryFilter('');
    setPriceTypeFilter('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
  };

  const getAvailableSubcategories = () => {
    if (!categoryFilter) return [];
    const category = categories.find(cat => cat.category_id === parseInt(categoryFilter));
    return category?.subcategories || [];
  };

  const handleMessageSeeker = async (service) => {
    try {
      console.log('💬 Starting conversation with seeker:', service);
      console.log('🔍 Available fields in service:', Object.keys(service));
      console.log('🔍 Service data:', {
        user_id: service.user_id,
        seeker_id: service.seeker_id,
        provider_id: service.provider_id,
        created_by: service.created_by,
        owner_id: service.owner_id
      });

      // Try to get the seeker's user_id - check multiple possible field names
      const seekerId = service.user_id || service.seeker_id || service.created_by || service.owner_id;

      if (!seekerId) {
        console.error('❌ No user_id found for service:', service);
        console.error('❌ All fields:', service);
        setError('Unable to start conversation. Service seeker information is missing.');
        return;
      }

      console.log('🔄 Creating/getting conversation with seeker ID:', seekerId);

      // Create or get existing conversation with the seeker
      const conversationData = await messagingService.createOrGetConversation(seekerId);

      console.log('✅ Conversation created/found:', conversationData);

      // Navigate to messages page in the dashboard
      // The dashboard will handle loading the conversation
      navigate('/provider-dashboard', {
        state: {
          activeSection: 'messages',
          conversationId: conversationData.conversation?.conversation_id || conversationData.conversation_id
        }
      });

    } catch (error) {
      console.error('❌ Error starting conversation:', error);
      setError('Failed to start conversation. Please try again.');
    }
  };

  const handleApplyToService = (service) => {
    // TODO: Implement apply functionality
    alert(`Apply functionality for "${service.title}" will be implemented soon!`);
  };

  const handleToggleFavorite = async (service, event) => {
    event.stopPropagation();

    try {
      console.log('🔄 Toggling favorite for service:', service);

      // Create a service object that matches the expected format for the API
      const serviceForApi = {
        listing_id: service.service_id, // Note: API expects listing_id but service uses service_id
        title: service.title,
        description: service.description,
        category: service.category_name || service.category,
        subcategory: service.subcategory_name || service.subcategory,
        price_type: service.price_type,
        base_price: service.base_price,
        min_price: service.min_price,
        max_price: service.max_price,
        provider_name: `${service.first_name} ${service.last_name}`,
        provider_first_name: service.first_name,
        provider_last_name: service.last_name,
        first_name: service.first_name,
        last_name: service.last_name,
        user_id: service.user_id || service.seeker_id || service.created_by,
        images: service.images,
        service_location: service.service_location,
        custom_location: service.custom_location,
        location: service.location || service.custom_location,
        estimated_duration: service.estimated_duration,
        duration_unit: service.duration_unit,
        created_at: service.created_at
      };

      console.log('📦 Service data prepared for favorites:', serviceForApi);

      const result = await favoritesManager.toggleFavorite(serviceForApi);

      console.log('✅ Favorite toggle result:', result);

      if (result.success) {
        // Update local favorites state
        const newFavorites = new Set(favorites);
        if (result.isFavorite) {
          newFavorites.add(service.service_id);
          console.log('❤️ Service added to favorites!');

          // Show notification popup
          setNotificationTitle(service.title);
          setNotificationMessage('has been added to favorites');
          setShowNotification(true);

          // Auto-hide after 3 seconds
          setTimeout(() => {
            setShowNotification(false);
          }, 3000);
        } else {
          newFavorites.delete(service.service_id);
          console.log('💔 Service removed from favorites!');

          // Show notification popup
          setNotificationTitle(service.title);
          setNotificationMessage('has been removed from favorites');
          setShowNotification(true);

          // Auto-hide after 3 seconds
          setTimeout(() => {
            setShowNotification(false);
          }, 3000);
        }
        setFavorites(newFavorites);

        // Show success message
        const action = result.isFavorite ? 'added to' : 'removed from';
        console.log(`✨ Service ${action} favorites!`);
      } else {
        console.error('❌ Failed to toggle favorite');
      }
    } catch (error) {
      console.error('❌ Error toggling favorite:', error);
    }
  };

  const formatPrice = (service) => {
    if (service.price_type === 'fixed' && service.base_price) {
      return `₱${service.base_price.toLocaleString()}`;
    } else if (service.price_type === 'hourly' && service.min_price && service.max_price) {
      return `₱${service.min_price.toLocaleString()} - ₱${service.max_price.toLocaleString()}/hr`;
    } else if (service.price_type === 'negotiable') {
      return 'Negotiable';
    }
    return 'Price not specified';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    return new Date(dateString).toLocaleDateString();
  };

  const truncateDescription = (description, maxLength = 100) => {
    if (!description) return '';
    return description.length > maxLength
      ? description.substring(0, maxLength) + '...'
      : description;
  };

  const formatServiceLocation = (service) => {
    if (service.custom_location) {
      return service.custom_location;
    } else if (service.service_location) {
      switch (service.service_location) {
        case 'provider_location':
          return 'At service provider location';
        case 'client_location':
          return 'At client location';
        case 'both':
          return 'Flexible location';
        default:
          return service.service_location;
      }
    }
    return 'Location not specified';
  };


  return (
    <div className="sp-browse-content">
      <div className="sp-scrollable-container">
        {/* Browse Services Header */}
        <div className="sp-browse-services-header">
          {/* Title Section */}
          <div className="sp-header-title-section">
            <h2>Browse Services</h2>
            <p>Discover and connect with professional service providers</p>
          </div>

          {/* Search and Filters Section */}
          <div className="sp-header-controls">
            <div className="sp-search-container">
              <input
                type="text"
                placeholder="Search services by title or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="sp-search-input"
                onKeyPress={(e) => e.key === 'Enter' && fetchSeekerServices()}
              />
              <button className="sp-search-btn" onClick={fetchSeekerServices} title="Search services">
                Search
              </button>
            </div>

            {/* Header Filters */}
            <div className="sp-header-filters">
              <div className="sp-header-filter-item">
                <label className="sp-header-filter-label">Category</label>
                <select
                  className="sp-header-filter-select"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setSubcategoryFilter(''); // Reset subcategory when category changes
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map(category => (
                    <option key={category.category_id} value={category.category_id}>
                      {category.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sp-header-filter-item">
                <label className="sp-header-filter-label">Rate Type</label>
                <select
                  className="sp-header-filter-select"
                  value={priceTypeFilter}
                  onChange={(e) => setPriceTypeFilter(e.target.value)}
                >
                  <option value="">Any Rate Type</option>
                  <option value="fixed">Fixed Rate</option>
                  <option value="hourly">Hourly Rate</option>
                  <option value="negotiable">Negotiable</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {error && <div className="sp-error-message">{error}</div>}

        {/* Services Grid */}
        <>
          {loading ? (
            <div className="sp-loading-services">
              <div className="sp-loading-spinner"></div>
              <p>Loading services...</p>
            </div>
          ) : (
            <div className="sp-services-grid">
              {services.length > 0 ? (
                services.map((service) => (
                  <article
                    key={service.service_id}
                    className="sp-service-card sp-clickable-card"
                  >
                  <div className="sp-service-card-header">
                    {service.images && service.images.length > 0 ? (
                    <div
                      className="sp-service-card-image"
                      style={{
                        backgroundImage: `url(${getImageBaseURL()}${service.images[0]})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    />
                  ) : (
                    <div className="sp-service-card-image sp-service-card-default-image">
                    </div>
                  )}
                  <div className="sp-service-card-category">
                    {service.category_name}
                  </div>
                </div>

                <div className="sp-service-card-body">
                  <h3 className="sp-service-title">{service.title}</h3>
                  <p className="sp-service-description">
                    {truncateDescription(service.description)}
                  </p>

                  <div className="sp-service-provider">
                    <span className="sp-provider-name">👤 {service.first_name} {service.last_name}</span>
                    <div className="sp-provider-rating">
                      ⭐ New <span className="sp-review-count">(0 reviews)</span>
                    </div>
                  </div>

                  <div className="sp-service-price">{formatPrice(service)}</div>

                  <div className="sp-service-info-row">
                    <div className="sp-service-info-item">
                      <span className="info-icon">⏱️</span>
                      {service.estimated_duration ? `${service.estimated_duration} ${service.duration_unit || 'hours'}` : '1.00 hours'}
                    </div>
                    <div className="sp-service-info-item">
                      <span className="info-icon">📍</span>
                      {formatServiceLocation(service)}
                    </div>
                  </div>

                  <div className="sp-service-info-item">
                    <span className="info-icon">📅</span>
                    Available: {formatDate(service.created_at)}
                  </div>

                  <div className="sp-service-card-actions">
                    <button
                      className={`sp-btn-sm-outline sp-favorite-btn ${favorites.has(service.service_id) ? 'favorited' : ''}`}
                      onClick={(e) => handleToggleFavorite(service, e)}
                      title={favorites.has(service.service_id) ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {favorites.has(service.service_id) ? '❤️' : '♡'}
                    </button>
                    <button
                      className="sp-btn-sm-outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedService(service);
                        setShowModal(true);
                      }}
                    >
                      👁️ View
                    </button>
                    <button
                      className="sp-btn-sm-outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMessageSeeker(service);
                      }}
                    >
                      💬 Message
                    </button>
                    <button
                      className="sp-btn-sm sp-apply-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApplyToService(service);
                      }}
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="sp-no-services-message">
              <div className="sp-no-services-icon">🔍</div>
              <h3>No Services Found</h3>
              <p>Try adjusting your filters or search criteria.</p>
            </div>
          )}
          </div>
          )}

          {/* Service Detail Modal */}
          {showModal && selectedService && (
            <div className="sp-modal-overlay" onClick={() => setShowModal(false)}>
              <div className="sp-modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="sp-modal-header">
                  <h2>{selectedService.title}</h2>
                  <button
                    className="sp-modal-close-btn"
                    onClick={() => setShowModal(false)}
                  >
                    ✕
                  </button>
                </div>

                <div className="sp-modal-body">
                  {/* Service Image - Only show if image exists */}
                  {selectedService.images && selectedService.images.length > 0 && (
                    <div className="sp-modal-image-section">
                      <div
                        className="sp-modal-image"
                        style={{
                          backgroundImage: `url(${getImageBaseURL()}${selectedService.images[0]})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                      />
                    </div>
                  )}

                  {/* Service Details */}
                  <div className="sp-modal-details">
                    <div className="sp-modal-provider-info">
                      <h3>Service Provider</h3>
                      <div className="sp-modal-provider-card">
                        <div className="sp-modal-provider-name">
                          👤 {selectedService.first_name} {selectedService.last_name}
                        </div>
                        <div className="sp-modal-provider-rating">
                          ⭐ New (0 reviews)
                        </div>
                      </div>
                    </div>

                    <div className="sp-modal-description">
                      <h3>Description</h3>
                      <p>{selectedService.description}</p>
                    </div>

                    <div className="sp-modal-service-info">
                      <div className="sp-modal-info-grid">
                        <div className="sp-modal-info-item">
                          <span className="sp-modal-info-label">Category:</span>
                          <span>{selectedService.category_name}</span>
                        </div>
                        <div className="sp-modal-info-item">
                          <span className="sp-modal-info-label">Subcategory:</span>
                          <span>{selectedService.subcategory_name}</span>
                        </div>
                        <div className="sp-modal-info-item">
                          <span className="sp-modal-info-label">Price:</span>
                          <span className="sp-modal-price">{formatPrice(selectedService)}</span>
                        </div>
                        <div className="sp-modal-info-item">
                          <span className="sp-modal-info-label">Duration:</span>
                          <span>
                            {selectedService.estimated_duration ?
                              `${selectedService.estimated_duration} ${selectedService.duration_unit || 'hours'}` :
                              '1.00 hours'
                            }
                          </span>
                        </div>
                        <div className="sp-modal-info-item">
                          <span className="sp-modal-info-label">Location:</span>
                          <span>{formatServiceLocation(selectedService)}</span>
                        </div>
                        <div className="sp-modal-info-item">
                          <span className="sp-modal-info-label">Available Since:</span>
                          <span>{formatDate(selectedService.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Skills Required */}
                    {selectedService.skills_required && selectedService.skills_required.length > 0 && (
                      <div className="sp-modal-skills">
                        <h3>Skills Required</h3>
                        <div className="sp-modal-skills-list">
                          {selectedService.skills_required.map((skill, index) => (
                            <span key={index} className="sp-modal-skill-tag">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sp-modal-footer">
                  <button
                    className="sp-modal-btn sp-modal-btn-outline"
                    onClick={() => {
                      handleMessageSeeker(selectedService);
                      setShowModal(false);
                    }}
                  >
                    💬 Message Provider
                  </button>
                  <button
                    className="sp-modal-btn sp-modal-btn-primary"
                    onClick={() => {
                      handleApplyToService(selectedService);
                      setShowModal(false);
                    }}
                  >
                    Apply to Service
                  </button>
                </div>
              </div>
            </div>
          )}
        </>

        {/* Favorite Notification Popup */}
        {showNotification && (
          <div className="sp-favorite-notification">
            <div className="sp-notification-icon">❤️</div>
            <div className="sp-notification-content">
              <div className="sp-notification-title">"{notificationTitle}"</div>
              <div className="sp-notification-message">{notificationMessage}</div>
            </div>
            <button
              className="sp-notification-close"
              onClick={() => setShowNotification(false)}
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderBrowseServices;