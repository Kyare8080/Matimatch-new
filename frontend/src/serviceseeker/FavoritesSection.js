import React, { useState, useEffect } from 'react';
import favoritesManager from '../services/FavoritesManager';

/**
 * FavoritesSection Component
 * Displays favorited job posts as flash cards with search, view, and remove functionality
 */
const FavoritesSection = ({ onViewService }) => {
  const [favorites, setFavorites] = useState([]);
  const [filteredFavorites, setFilteredFavorites] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [isLoading, setIsLoading] = useState(true);

  // Load favorites on component mount
  useEffect(() => {
    loadFavorites();

    // Listen for favorites changes
    const handleFavoritesChange = (updatedFavorites) => {
      console.log('🔔 FavoritesSection: Received favorites update from manager:', updatedFavorites.length, 'favorites');
      setFavorites(updatedFavorites);
      applyFilters(updatedFavorites, searchQuery, selectedCategory);
    };

    favoritesManager.addListener(handleFavoritesChange);

    // Cleanup listener on unmount
    return () => {
      favoritesManager.removeListener(handleFavoritesChange);
    };
  }, []);

  // Apply filters when search or category changes (original useEffect removed)

  const loadFavorites = async () => {
    setIsLoading(true);
    try {
      const allFavorites = await favoritesManager.getAllFavorites();
      console.log('📋 Loaded favorites data:', allFavorites);
      if (allFavorites.length > 0) {
        const sample = allFavorites[0];
        console.log('📋 Sample favorite data:', sample);
        console.log('📋 Sample data fields:');
        console.log('  - category:', sample.category);
        console.log('  - subcategory:', sample.subcategory);
        console.log('  - location:', sample.location);
        console.log('  - price:', sample.price);
        console.log('  - provider_name:', sample.provider_name);
        console.log('  - title:', sample.title);
      }
      setFavorites(allFavorites);
      applyFilters(allFavorites, searchQuery, selectedCategory);
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = async (favList, query, category) => {
    // Ensure favList is an array
    if (!Array.isArray(favList)) {
      console.error('favList is not an array:', favList);
      setFilteredFavorites([]);
      return;
    }

    let filtered = [...favList];

    // Apply category filter
    if (category && category !== 'all') {
      filtered = await favoritesManager.filterByCategory(category);
    }

    // Apply search filter
    if (query && query.trim() !== '') {
      filtered = filtered.filter(favorite =>
        favorite.title?.toLowerCase().includes(query.toLowerCase()) ||
        favorite.description?.toLowerCase().includes(query.toLowerCase()) ||
        favorite.category?.toLowerCase().includes(query.toLowerCase()) ||
        favorite.subcategory?.toLowerCase().includes(query.toLowerCase()) ||
        favorite.provider_name?.toLowerCase().includes(query.toLowerCase()) ||
        favorite.location?.toLowerCase().includes(query.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let valueA, valueB;

      switch (sortBy) {
        case 'date':
          valueA = new Date(a.favorited_at);
          valueB = new Date(b.favorited_at);
          break;
        case 'title':
          valueA = a.title?.toLowerCase() || '';
          valueB = b.title?.toLowerCase() || '';
          break;
        case 'category':
          valueA = a.category?.toLowerCase() || '';
          valueB = b.category?.toLowerCase() || '';
          break;
        case 'price':
          valueA = parseFloat(a.price) || 0;
          valueB = parseFloat(b.price) || 0;
          break;
        default:
          return 0;
      }

      if (valueA < valueB) return sortOrder === 'asc' ? -1 : 1;
      if (valueA > valueB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredFavorites(filtered);
  };

  // Update applyFilters call in useEffect to handle async
  useEffect(() => {
    const applyFiltersAsync = async () => {
      await applyFilters(favorites, searchQuery, selectedCategory);
    };
    applyFiltersAsync();
  }, [favorites, searchQuery, selectedCategory, sortBy, sortOrder]);

  // Auto-refresh favorites and cleanup expired ones every 3 seconds
  useEffect(() => {
    const autoRefreshInterval = setInterval(async () => {
      try {
        console.log('🔄 FavoritesSection: Auto-refreshing favorites and checking for expired posts');

        // Auto-cleanup of expired favorites
        try {
          const cleanupResult = await favoritesManager.cleanupExpiredFavorites();
          if (cleanupResult.success && cleanupResult.removedCount > 0) {
            console.log(`🧹 Auto-cleanup: Removed ${cleanupResult.removedCount} expired favorites automatically`);
          }
        } catch (cleanupError) {
          console.error('Error in auto-cleanup:', cleanupError);
        }

        // Then refresh the favorites list
        const updatedFavorites = await favoritesManager.getAllFavorites();
        if (updatedFavorites.length !== favorites.length ||
            JSON.stringify(updatedFavorites) !== JSON.stringify(favorites)) {
          console.log('🔄 FavoritesSection: Found changes, updating UI');
          setFavorites(updatedFavorites);
          applyFilters(updatedFavorites, searchQuery, selectedCategory);
        }
      } catch (error) {
        console.error('Error in favorites auto-refresh:', error);
      }
    }, 3000); // 3 seconds for more responsive updates

    return () => clearInterval(autoRefreshInterval);
  }, [favorites.length, searchQuery, selectedCategory]);

  const handleRemoveFavorite = async (listingId) => {
    const success = await favoritesManager.removeFromFavorites(listingId);
    if (success) {
      // Show success message or animation
      console.log('Removed from favorites successfully');
    }
  };

  const handleViewService = (favorite) => {
    if (onViewService) {
      onViewService(favorite);
    }
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
  };

  const handleSortChange = (e) => {
    const [newSortBy, newSortOrder] = e.target.value.split('-');
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Unknown date';
    }
  };

  const formatPrice = (price) => {
    if (!price) return 'Price not specified';
    return `₱${parseFloat(price).toLocaleString()}`;
  };

  const [categories, setCategories] = useState([]);

  // Load categories when component mounts
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const availableCategories = await favoritesManager.getAvailableCategories();
        setCategories(availableCategories);
      } catch (error) {
        console.error('Error loading categories:', error);
      }
    };
    loadCategories();
  }, [favorites]); // Reload categories when favorites change


  if (isLoading) {
    return (
      <div className="favorites-section">
        <div className="favorites-loading">
          <div className="loading-spinner"></div>
          <p>Loading your favorites...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="favorites-section">
      {/* Browse Services Style Header */}
      <div className="browse-services-header favorites-header">
        <div className="header-content">
          <h2>My Favorites</h2>
          <p>{favorites.length} {favorites.length === 1 ? 'job post' : 'job posts'} saved for later</p>
        </div>

        <div className="header-actions">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                placeholder="Search favorites by title, category, or provider..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="search-input"
                onKeyPress={(e) => e.key === 'Enter' && applyFilters(favorites, searchQuery, selectedCategory)}
              />
              {searchQuery && (
                <button
                  className="clear-search-btn"
                  onClick={handleClearSearch}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={selectedCategory}
              onChange={handleCategoryChange}
              className="header-filter-select"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            {(searchQuery || selectedCategory !== 'all') && (
              <button onClick={handleClearSearch} className="header-clear-btn">
                Clear Filters
              </button>
            )}

          </div>
        </div>
      </div>


      {/* Favorites Grid */}
      <div className="favorites-grid">
        {filteredFavorites.length === 0 ? (
          <div className="no-favorites">
            {favorites.length === 0 ? (
              <>
                <div className="no-favorites-icon">💙</div>
                <h3>No Favorites Yet</h3>
                <p>Start browsing job posts and add them to your favorites!</p>
                <p>Click the "♡ Add to Favorites" button on any job post to save it here.</p>
              </>
            ) : (
              <>
                <div className="no-results-icon">🔍</div>
                <h3>No Results Found</h3>
                <p>No favorites match your current search or filter criteria.</p>
                <button onClick={handleClearSearch} className="clear-filters-btn">
                  Clear Filters
                </button>
              </>
            )}
          </div>
        ) : (
          filteredFavorites.map((favorite) => (
            <div key={favorite.favorite_id || favorite.listing_id} className="favorite-card">
              <div className="favorite-card-header">
                <div className="favorite-meta">
                  <span className="favorite-date">
                    Saved {formatDate(favorite.favorited_at)}
                  </span>
                  <span className="favorite-category">{favorite.category || 'No Category'}</span>
                </div>
                <button
                  onClick={() => handleRemoveFavorite(favorite.listing_id)}
                  className="remove-favorite-btn"
                  title="Remove from favorites"
                >
                  ❤️
                </button>
              </div>

              <div className="favorite-card-content">
                <h3 className="favorite-title">{favorite.title}</h3>
                <p className="favorite-description">
                  {favorite.description?.length > 120
                    ? `${favorite.description.substring(0, 120)}...`
                    : favorite.description
                  }
                </p>

                <div className="favorite-details">
                  <div className="favorite-detail-item">
                    <span className="detail-label">Provider:</span>
                    <span className="detail-value">{favorite.provider_name || 'Unknown'}</span>
                  </div>
                  <div className="favorite-detail-item">
                    <span className="detail-label">Location:</span>
                    <span className="detail-value">{favorite.location || 'Not specified'}</span>
                  </div>
                  <div className="favorite-detail-item">
                    <span className="detail-label">Price:</span>
                    <span className="detail-value price">{formatPrice(favorite.price)}</span>
                  </div>
                  <div className="favorite-detail-item">
                    <span className="detail-label">Type:</span>
                    <span className="detail-value">{favorite.subcategory || 'Not specified'}</span>
                  </div>
                </div>
              </div>

              <div className="favorite-card-actions">
                <button
                  onClick={() => handleViewService(favorite)}
                  className="view-service-btn"
                >
                  <span className="btn-icon">👁️</span>
                  <span>View Details</span>
                </button>
                <button
                  onClick={() => handleRemoveFavorite(favorite.listing_id)}
                  className="remove-from-favorites-btn"
                >
                  <span className="btn-icon">🗑️</span>
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
};

export default FavoritesSection;