import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProviderBrowseServices.css'; // Reuse the base styling
import './ProviderFavoriteServices.css'; // Custom favorites styling
import BaseApiService from '../components/BaseApiService.js';
import MessagingService from '../components/MessagingService.js';
import favoritesManager from '../services/FavoritesManager.js';

const ProviderFavoriteServices = ({ onNavigate }) => {
  const [services, setServices] = useState([]);
  const [allFavorites, setAllFavorites] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showImageViewer, setShowImageViewer] = useState(false);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const navigate = useNavigate();
  const apiService = new BaseApiService();
  const messagingService = new MessagingService();

  // Get the base URL for images (without /api suffix)
  const getImageBaseURL = () => {
    const apiBase = apiService.baseURL; // http://localhost:5000/api
    return apiBase.replace('/api', ''); // http://localhost:5000
  };

  // Fetch all categories from database
  const loadAllCategories = async () => {
    try {
      const response = await apiService.get('/categories');
      if (response && response.categories) {
        // Extract category names from category objects
        const categoryNames = response.categories.map(cat =>
          typeof cat === 'string' ? cat : cat.category_name
        );
        setAllCategories(categoryNames);
      }
    } catch (error) {
      console.error('❌ Error loading categories:', error);
    }
  };

  // Load favorite services
  const loadFavoriteServices = async () => {
    try {
      setLoading(true);
      console.log('🔍 ProviderFavoriteServices: Loading favorite services...');

      const favoriteServices = await favoritesManager.getAllFavorites();
      console.log('📋 ProviderFavoriteServices: Favorite services loaded:', favoriteServices);
      console.log('📋 ProviderFavoriteServices: Number of favorites:', favoriteServices?.length || 0);

      if (favoriteServices && favoriteServices.length > 0) {
        console.log('📋 ProviderFavoriteServices: Sample favorite:', favoriteServices[0]);
      }

      // Store all favorites
      setAllFavorites(favoriteServices);

      // Apply local filters
      let filteredServices = favoriteServices;

      // Search filter
      if (searchTerm) {
        filteredServices = filteredServices.filter(service =>
          service.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          service.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          service.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          service.provider_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      // Category filter
      if (categoryFilter) {
        filteredServices = filteredServices.filter(service =>
          service.category === categoryFilter
        );
      }

      // Sort services
      if (sortBy === 'newest') {
        filteredServices.sort((a, b) => new Date(b.favorited_at) - new Date(a.favorited_at));
      } else if (sortBy === 'title') {
        filteredServices.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      } else if (sortBy === 'price_low') {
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
      }

      setServices(filteredServices);
    } catch (error) {
      console.error('❌ Error loading favorite services:', error);
      setError('Failed to load favorite services. Please try again.');
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllCategories();
    loadFavoriteServices();
  }, []);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadFavoriteServices();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, categoryFilter, sortBy]);

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setSortBy('newest');
  };

  const handleRemoveFromFavorites = async (service, event) => {
    event.stopPropagation();

    try {
      const success = await favoritesManager.removeFromFavorites(service.listing_id);
      if (success) {
        // Reload favorites
        await loadFavoriteServices();
        console.log('Service removed from favorites!');
      } else {
        console.error('Failed to remove from favorites');
      }
    } catch (error) {
      console.error('Error removing from favorites:', error);
    }
  };

  const handleMessageSeeker = async (service) => {
    try {
      console.log('💬 Starting conversation with seeker from favorites:', service);
      console.log('🔍 Available fields in service:', Object.keys(service));

      // Try to get the seeker's user_id - check multiple possible field names
      const seekerId = service.user_id || service.seeker_id || service.created_by || service.owner_id;

      if (!seekerId) {
        console.error('❌ No user_id found for service:', service);
        setError('Unable to start conversation. Service seeker information is missing.');
        return;
      }

      console.log('🔄 Creating/getting conversation with seeker ID:', seekerId);

      // Create or get existing conversation with the seeker
      const conversationData = await messagingService.createOrGetConversation(seekerId);

      console.log('✅ Conversation created/found:', conversationData);

      // Navigate to messages page in the dashboard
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
    if (service.location) {
      return service.location;
    } else if (service.custom_location) {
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
    <div className="sp-browse-content provider-favorite-services">
      <div className="sp-scrollable-container">
        {/* Favorite Services Header */}
        <div className="sp-browse-services-header">
          <div className="sp-header-title-section">
            <h2>Favorite Services</h2>
            <p>Your saved service posts from seekers ({services.length} saved)</p>
          </div>

          <div className="sp-header-controls">
            <div className="sp-search-container">
              <input
                type="text"
                placeholder="Search favorite services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="sp-search-input"
                onKeyPress={(e) => e.key === 'Enter' && loadFavoriteServices()}
              />
              <button className="sp-search-btn" onClick={loadFavoriteServices}>
                Search
              </button>
            </div>

            <div className="sp-filter-group">
              <label className="sp-filter-label">Category</label>
              <select
                className="sp-filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                {allCategories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="sp-filter-group">
              <label className="sp-filter-label">Sort by</label>
              <select
                className="sp-filter-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Recently Added</option>
                <option value="title">Title A-Z</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {error && <div className="sp-error-message">{error}</div>}

        {/* Services Grid */}
        {loading ? (
          <div className="sp-loading-services">
            <div className="sp-loading-spinner"></div>
            <p>Loading favorite services...</p>
          </div>
        ) : (
          <div className="sp-services-grid">
            {services.length > 0 ? (
              services.map((service) => (
                <article
                  key={service.favorite_id || service.listing_id}
                  className="sp-service-card sp-clickable-card"
                >
                  {/* Heart icon in top right */}
                  <button
                    className="sp-heart-icon"
                    onClick={(e) => handleRemoveFromFavorites(service, e)}
                    title="Remove from favorites"
                  >
                    ❤️
                  </button>

                  {/* Card Content */}
                  <div className="sp-service-card-body">
                    {/* Saved date and category */}
                    <div className="sp-card-meta">
                      <span className="sp-saved-text">Saved {formatDate(service.favorited_at)}</span>
                      <span className="sp-category-link">{service.category || 'General'}</span>
                    </div>

                    {/* Title */}
                    <h3 className="sp-service-title">{service.title}</h3>

                    {/* Description */}
                    <p className="sp-service-description">
                      {service.description || 'No description provided.'}
                    </p>

                    {/* Info Grid */}
                    <div className="sp-info-grid">
                      <div className="sp-info-row">
                        <span className="sp-info-label">PROVIDER:</span>
                        <span className="sp-info-value">{service.provider_name || `${service.provider_first_name} ${service.provider_last_name}`}</span>
                      </div>
                      <div className="sp-info-row">
                        <span className="sp-info-label">LOCATION:</span>
                        <span className="sp-info-value">{formatServiceLocation(service)}</span>
                      </div>
                      <div className="sp-info-row">
                        <span className="sp-info-label">PRICE:</span>
                        <span className="sp-info-value sp-price-value">{formatPrice(service)}</span>
                      </div>
                      <div className="sp-info-row">
                        <span className="sp-info-label">TYPE:</span>
                        <span className="sp-info-value">{service.subcategory || 'Service'}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="sp-service-card-actions">
                      <button
                        className="sp-btn-view"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedService(service);
                          setShowModal(true);
                        }}
                      >
                        👁️ View Details
                      </button>
                      <button
                        className="sp-btn-remove"
                        onClick={(e) => handleRemoveFromFavorites(service, e)}
                      >
                        🗑️ Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="sp-no-services-message">
                <div className="sp-no-services-icon">🧡</div>
                {categoryFilter && allFavorites.length > 0 ? (
                  <>
                    <h3>No Results Found</h3>
                    <p>No favorites found in the "{categoryFilter}" category.</p>
                    <button
                      className="sp-browse-link"
                      onClick={clearFilters}
                    >
                      Clear Filters
                    </button>
                  </>
                ) : searchTerm && allFavorites.length > 0 ? (
                  <>
                    <h3>No Results Found</h3>
                    <p>No favorites match your search "{searchTerm}".</p>
                    <button
                      className="sp-browse-link"
                      onClick={clearFilters}
                    >
                      Clear Search
                    </button>
                  </>
                ) : (
                  <>
                    <h3>No Favorite Services Yet</h3>
                    <p>You haven't saved any service posts yet.</p>
                    <p>Browse services and click the heart icon to save them here!</p>
                    <button
                      className="sp-browse-link"
                      onClick={() => {
                        if (onNavigate) {
                          onNavigate('browse-jobs');
                        } else {
                          navigate('/provider-dashboard', { state: { activeSection: 'browse-jobs' } });
                        }
                      }}
                    >
                      🔍 Browse Services
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Service Detail Modal - Seeker Style with Sections */}
        {showModal && selectedService && (
          <div className="service-modal-overlay" onClick={() => setShowModal(false)}>
            <div className="service-modal" onClick={(e) => e.stopPropagation()}>
              <div className="service-modal-header">
                <h2>{selectedService.title}</h2>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowModal(false)}
                >
                  ✕
                </button>
              </div>

              <div className="service-modal-body">
                {/* Job Images Section - Full Width */}
                {(() => {
                  let imageArray = [];
                  if (selectedService.images) {
                    if (typeof selectedService.images === 'string') {
                      try {
                        imageArray = JSON.parse(selectedService.images);
                      } catch (e) {
                        imageArray = selectedService.images.split(',').map(img => img.trim());
                      }
                    } else if (Array.isArray(selectedService.images)) {
                      imageArray = selectedService.images;
                    }
                  }

                  const baseURL = getImageBaseURL();
                  const validImages = imageArray
                    .filter(img => img && img.trim() !== '')
                    .map(img => img.startsWith('http') ? img : `${baseURL}${img.startsWith('/') ? '' : '/'}${img}`);

                  return validImages.length > 0 ? (
                    <div className="modal-section modal-section-full-width">
                      <div className="section-header">
                        <span className="section-icon">📷</span>
                        <span className="section-title">Job Images</span>
                      </div>
                      <div className="section-content">
                        <div className="job-images-gallery">
                          {validImages.map((image, index) => (
                            <img
                              key={index}
                              src={image}
                              alt={`Job image ${index + 1}`}
                              className="job-image"
                              onClick={() => {
                                setCurrentImageIndex(index);
                                setShowImageViewer(true);
                              }}
                              onError={(e) => {
                                console.error('Image failed to load:', image);
                                e.target.style.display = 'none';
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null;
                })()}

                <div className="modal-content-grid">
                  {/* Left Column */}
                  <div className="modal-left-column">
                    {/* Description Section */}
                    <div className="modal-section">
                      <div className="section-header">
                        <span className="section-icon">📝</span>
                        <span className="section-title">Description</span>
                      </div>
                      <div className="section-content">
                        <p>{selectedService.description || 'No description provided.'}</p>
                      </div>
                    </div>

                    {/* Service Details Section */}
                    <div className="modal-section">
                      <div className="section-header">
                        <span className="section-icon">ℹ️</span>
                        <span className="section-title">Service Details</span>
                      </div>
                      <div className="section-content">
                        <div className="details-row">
                          <div className="detail-box">
                            <span className="detail-label">Category</span>
                            <span className="detail-value">{selectedService.category || 'General'}</span>
                          </div>
                          <div className="detail-box">
                            <span className="detail-label">Subcategory</span>
                            <span className="detail-value">{selectedService.subcategory || 'Service'}</span>
                          </div>
                        </div>
                        <div className="details-row">
                          <div className="detail-box">
                            <span className="detail-label">Price</span>
                            <span className="detail-value price-highlight">{formatPrice(selectedService)}</span>
                          </div>
                          <div className="detail-box">
                            <span className="detail-label">Duration</span>
                            <span className="detail-value">
                              {selectedService.estimated_duration ?
                                `${selectedService.estimated_duration} ${selectedService.duration_unit || 'hours'}` :
                                '1.00 hours'
                              }
                            </span>
                          </div>
                        </div>
                        <div className="details-row">
                          <div className="detail-box">
                            <span className="detail-label">Location</span>
                            <span className="detail-value">{formatServiceLocation(selectedService)}</span>
                          </div>
                          <div className="detail-box">
                            <span className="detail-label">Saved On</span>
                            <span className="detail-value">{formatDate(selectedService.favorited_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="modal-right-column">
                    {/* Provider Info Section */}
                    <div className="modal-section">
                      <div className="section-header">
                        <span className="section-icon">👤</span>
                        <span className="section-title">Service Seeker</span>
                      </div>
                      <div className="section-content">
                        <div className="provider-info">
                          <div className="provider-name-display">
                            {selectedService.provider_name || `${selectedService.provider_first_name} ${selectedService.provider_last_name}`}
                          </div>
                          <div className="provider-rating-display">
                            ⭐ {selectedService.provider_rating || 'New'} ({selectedService.provider_reviews || 0} reviews)
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="modal-actions-section">
                      <button
                        className="modal-action-btn btn-primary"
                        onClick={() => {
                          handleApplyToService(selectedService);
                          setShowModal(false);
                        }}
                      >
                        ✓ Apply to Service
                      </button>
                      <button
                        className="modal-action-btn btn-outline"
                        onClick={() => {
                          handleMessageSeeker(selectedService);
                          setShowModal(false);
                        }}
                      >
                        💬 Message Seeker
                      </button>
                      <button
                        className="modal-action-btn btn-danger"
                        onClick={() => {
                          handleRemoveFromFavorites(selectedService, { stopPropagation: () => {} });
                          setShowModal(false);
                        }}
                      >
                        🗑️ Remove from Favorites
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Image Viewer Modal */}
        {showImageViewer && selectedService && (() => {
          let imageArray = [];
          if (selectedService.images) {
            if (typeof selectedService.images === 'string') {
              try {
                imageArray = JSON.parse(selectedService.images);
              } catch (e) {
                imageArray = selectedService.images.split(',').map(img => img.trim());
              }
            } else if (Array.isArray(selectedService.images)) {
              imageArray = selectedService.images;
            }
          }

          const baseURL = getImageBaseURL();
          const validImages = imageArray
            .filter(img => img && img.trim() !== '')
            .map(img => img.startsWith('http') ? img : `${baseURL}${img.startsWith('/') ? '' : '/'}${img}`);

          const handleNextImage = () => {
            setCurrentImageIndex((prev) => (prev + 1) % validImages.length);
          };

          const handlePrevImage = () => {
            setCurrentImageIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
          };

          return (
            <div className="image-viewer-overlay" onClick={() => setShowImageViewer(false)}>
              <div className="image-viewer-content" onClick={(e) => e.stopPropagation()}>
                <button className="image-viewer-close" onClick={() => setShowImageViewer(false)}>✕</button>

                {validImages.length > 1 && (
                  <>
                    <button className="image-viewer-prev" onClick={handlePrevImage}>‹</button>
                    <button className="image-viewer-next" onClick={handleNextImage}>›</button>
                  </>
                )}

                <img
                  src={validImages[currentImageIndex]}
                  alt={`Job image ${currentImageIndex + 1}`}
                  className="image-viewer-img"
                />

                <div className="image-viewer-counter">
                  {currentImageIndex + 1} / {validImages.length}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default ProviderFavoriteServices;