import React from 'react';

/**
 * Browse Services Component
 * Handles service browsing, filtering, and service interactions
 */
const BrowseServices = ({
  browseServices,
  categories,
  searchFilters,
  availableSubcategories,
  isLoadingServices,
  onFilterChange,
  onClearFilters,
  onServiceAction,
  onServiceDetails,
  onFetchServices,
  browsingService,
  isServiceFavorited
}) => {
  return (
    <div className="browse-content">
      {/* Browse Services Header */}
      <div className="browse-services-header">
        <div className="header-layout">
          <div className="header-content">
            <h2>Browse Services</h2>
            <p>Discover and connect with professional service providers</p>
          </div>
          <div className="header-actions">
            <div className="search-container">
              <input
                type="text"
                placeholder="Search services by title or description..."
                value={searchFilters.search}
                onChange={(e) => onFilterChange('search', e.target.value)}
                className="search-input"
                onKeyPress={(e) => e.key === 'Enter' && onFetchServices()}
              />
              <button className="search-btn" onClick={onFetchServices} title="Search services">
                Search
              </button>
            </div>

            <select
              className="header-filter-select"
              value={searchFilters.category || ''}
              onChange={(e) => onFilterChange('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category.category_id} value={category.category_id}>
                  {category.category_name}
                </option>
              ))}
            </select>

            <select
              className="header-filter-select"
              value={searchFilters.priceType || ''}
              onChange={(e) => onFilterChange('priceType', e.target.value)}
            >
              <option value="">Any Rate Type</option>
              <option value="fixed">Fixed Rate</option>
              <option value="hourly">Hourly Rate</option>
              <option value="negotiable">Negotiable</option>
            </select>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      {isLoadingServices ? (
        <div className="loading-services">
          <div className="loading-spinner"></div>
          <p>Loading services...</p>
        </div>
      ) : (
        <div className="services-grid">
          {browseServices.length > 0 ? (
            browseServices.map((service) => (
              <article
                key={service.listing_id}
                className="service-card clickable-card"
                onClick={() => onServiceDetails(service.listing_id)}
              >
                <div className="service-card-header">
                  {service.images && service.images.length > 0 ? (
                    <div
                      className="service-card-image"
                      style={{
                        backgroundImage: `url(${browsingService.getImageUrl(service.images[0].path)})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    />
                  ) : (
                    <div className="service-card-image service-card-no-image">
                      <span className="no-image-icon">📋</span>
                    </div>
                  )}
                  <div className="service-card-category">
                    {service.category_name}
                  </div>
                </div>

                <div className="service-card-body">
                  <h3 className="service-title">{service.title}</h3>
                  <p className="service-description">
                    {browsingService.truncateDescription(service.description)}
                  </p>

                  <div className="service-meta">
                    <div className="service-provider">
                      <span className="provider-name">👤 {service.provider_name}</span>
                      <div className="provider-rating">
                        ⭐ {browsingService.formatProviderRating(service.provider_rating)}
                        <span className="review-count">({service.provider_review_count} reviews)</span>
                      </div>
                    </div>

                    <div className="service-details">
                      <div className="service-price">{browsingService.formatPrice(service)}</div>
                      {service.estimated_duration && (
                        <div className="service-duration">
                          ⏱️ {service.estimated_duration} {service.duration_unit}
                        </div>
                      )}
                      <div className="service-location">
                        📍 {browsingService.formatServiceLocation(service)}
                      </div>
                      {service.service_date && (
                        <div className="service-date">
                          📅 Available: {new Date(service.service_date).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="service-card-actions">
                    <button
                      className={`btn-sm-outline favorite-btn ${isServiceFavorited && isServiceFavorited(service.listing_id) ? 'favorited' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onServiceAction(service.listing_id, 'favorite');
                      }}
                    >
                      {isServiceFavorited && isServiceFavorited(service.listing_id) ? '❤️' : '♡'}
                    </button>
                    <button
                      className="btn-sm-outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onServiceAction(service.listing_id, 'message');
                      }}
                    >
                      💬 Message
                    </button>
                    <button
                      className="btn-sm apply-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onServiceAction(service.listing_id, 'apply');
                      }}
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="no-services">
              <div className="no-services-icon">🔍</div>
              <h3>No services found</h3>
              <p>Try adjusting your search criteria or browse all available services.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BrowseServices;