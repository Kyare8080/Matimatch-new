import { authenticatedFetch } from '../apiUtils';

/**
 * FavoritesManager - Object-Oriented class for managing favorite job posts
 * Handles all favorites-related operations using database API calls
 */

class FavoritesManager {
  constructor() {
    this.favorites = [];
    this.listeners = [];
    this.isLoaded = false;
    this.refreshInterval = null;
    this.refreshIntervalMs = 5000; // 5 seconds, same as messages
    this.dashboardRefreshCallback = null; // Callback to refresh dashboard data
  }

  /**
   * Set callback function to refresh dashboard favorites data
   * @param {Function} callback - Function to refresh favorites in dashboard
   */
  setDashboardRefreshCallback(callback) {
    this.dashboardRefreshCallback = callback;
  }

  /**
   * Trigger immediate expiry check for faster notifications
   * @returns {Promise<boolean>} Success status
   */
  async triggerExpiryCheck() {
    try {
      console.log('🚀 Triggering immediate expiry check for faster notifications...');
      const response = await authenticatedFetch('/favorites/trigger-expiry-check', {
        method: 'POST'
      });

      if (response.ok) {
        console.log('✅ Expiry check triggered successfully');
        return true;
      } else {
        console.error('Failed to trigger expiry check:', response.statusText);
        return false;
      }
    } catch (error) {
      console.error('Error triggering expiry check:', error);
      return false;
    }
  }

  /**
   * Load favorites from database
   * @returns {Promise<Array>} Array of favorite job posts
   */
  async loadFavorites() {
    try {
      // First trigger an immediate expiry check for faster notifications
      await this.triggerExpiryCheck();

      console.log('🔄 FavoritesManager: Fetching favorites from /api/favorites');
      const response = await authenticatedFetch('/favorites');
      console.log('📡 FavoritesManager: Response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('📦 FavoritesManager: Raw response:', result);

        const newFavorites = result.success && Array.isArray(result.data) ? result.data : [];
        console.log('📋 FavoritesManager: Parsed favorites count:', newFavorites.length);

        if (newFavorites.length > 0) {
          console.log('📋 FavoritesManager: Sample favorite:', newFavorites[0]);
        }

        // Smart merge: detect actual changes
        const hasChanges = this.detectChanges(this.favorites, newFavorites);

        if (hasChanges) {
          console.log('🔄 Favorites changed:', {
            previous: this.favorites.length,
            current: newFavorites.length,
            change: newFavorites.length - this.favorites.length
          });
        }

        this.favorites = newFavorites;
        this.isLoaded = true;
        this.notifyListeners();
        return this.favorites;
      } else {
        console.error('❌ FavoritesManager: Failed to load favorites:', response.statusText);
        const errorData = await response.json().catch(() => null);
        console.error('❌ FavoritesManager: Error data:', errorData);
        this.favorites = [];
        return this.favorites;
      }
    } catch (error) {
      console.error('❌ FavoritesManager: Error loading favorites:', error);
      this.favorites = [];
      return this.favorites;
    }
  }

  /**
   * Detect changes between old and new favorites
   * @private
   * @param {Array} oldFavorites - Previous favorites
   * @param {Array} newFavorites - New favorites
   * @returns {boolean} Whether changes were detected
   */
  detectChanges(oldFavorites, newFavorites) {
    if (!oldFavorites || oldFavorites.length !== newFavorites.length) {
      return true;
    }

    // Check if any favorite IDs are different
    const oldIds = new Set(oldFavorites.map(fav => fav.listing_id));
    const newIds = new Set(newFavorites.map(fav => fav.listing_id));

    // Check if there are new or removed favorites
    for (const id of newIds) {
      if (!oldIds.has(id)) return true;
    }
    for (const id of oldIds) {
      if (!newIds.has(id)) return true;
    }

    // Also check for content changes in existing favorites
    // This ensures we detect when job post details are updated
    for (const newFav of newFavorites) {
      const oldFav = oldFavorites.find(f => f.listing_id === newFav.listing_id);
      if (oldFav) {
        // Check key fields that might change
        if (
          oldFav.title !== newFav.title ||
          oldFav.description !== newFav.description ||
          oldFav.price !== newFav.price ||
          oldFav.category !== newFav.category ||
          oldFav.subcategory !== newFav.subcategory ||
          oldFav.location !== newFav.location ||
          oldFav.provider_name !== newFav.provider_name
        ) {
          console.log('🔄 Content change detected in favorite:', newFav.listing_id);
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Ensure favorites are loaded
   * @private
   */
  async ensureLoaded() {
    if (!this.isLoaded) {
      await this.loadFavorites();
    }
  }

  /**
   * Add a job post to favorites
   * @param {Object} jobPost - The job post object to add
   * @returns {Promise<boolean>} Success status
   */
  async addToFavorites(jobPost) {
    try {
      const response = await authenticatedFetch('/favorites', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: jobPost.listing_id
        })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Add to local cache
          const favorite = {
            ...jobPost,
            favorited_at: new Date().toISOString(),
            favorite_id: result.data.favorite_id
          };
          this.favorites.unshift(favorite);
          this.notifyListeners();

          // Refresh dashboard favorites count
          if (this.dashboardRefreshCallback) {
            this.dashboardRefreshCallback();
          }

          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('Error adding to favorites:', error);
      return false;
    }
  }

  /**
   * Remove a job post from favorites
   * @param {string} listingId - The listing ID to remove
   * @returns {Promise<boolean>} Success status
   */
  async removeFromFavorites(listingId) {
    try {
      const response = await authenticatedFetch(`/favorites/${listingId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Remove from local cache
          this.favorites = this.favorites.filter(fav => fav.listing_id !== listingId);
          this.notifyListeners();

          // Refresh dashboard favorites count
          if (this.dashboardRefreshCallback) {
            this.dashboardRefreshCallback();
          }

          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('Error removing from favorites:', error);
      return false;
    }
  }

  /**
   * Toggle favorite status of a job post
   * @param {Object} jobPost - The job post object
   * @returns {Promise<Object>} Result with success status and current state
   */
  async toggleFavorite(jobPost) {
    try {
      console.log('🔄 FavoritesManager: Toggling favorite for listing_id:', jobPost.listing_id);

      const response = await authenticatedFetch('/favorites/toggle', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: jobPost.listing_id
        })
      });

      console.log('📡 Toggle response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Toggle response data:', result);

        if (result.success) {
          const { is_favorited, action, favorite_id } = result.data;

          if (action === 'added') {
            // Add to local cache
            const favorite = {
              ...jobPost,
              favorited_at: new Date().toISOString(),
              favorite_id: favorite_id
            };
            this.favorites.unshift(favorite);
            console.log('➕ Added to local cache');
          } else {
            // Remove from local cache
            this.favorites = this.favorites.filter(fav => fav.listing_id !== jobPost.listing_id);
            console.log('➖ Removed from local cache');
          }

          this.notifyListeners();

          // Refresh dashboard favorites count
          if (this.dashboardRefreshCallback) {
            this.dashboardRefreshCallback();
          }

          return { success: true, isFavorite: is_favorited, action };
        }
      } else {
        const errorData = await response.json();
        console.error('❌ Toggle failed:', errorData);
      }

      return { success: false, isFavorite: this.isFavorite(jobPost.listing_id), action: 'failed' };
    } catch (error) {
      console.error('❌ Error toggling favorite:', error);
      return { success: false, isFavorite: this.isFavorite(jobPost.listing_id), action: 'failed' };
    }
  }

  /**
   * Check if a job post is in favorites
   * @param {string} listingId - The listing ID to check
   * @returns {Promise<boolean>} Whether the job post is favorited
   */
  async isFavorite(listingId) {
    try {
      // First check local cache
      if (this.isLoaded) {
        return this.favorites.some(fav => fav.listing_id === listingId);
      }

      // If not loaded, check with API
      const response = await authenticatedFetch(`/favorites/check/${listingId}`);

      if (response.ok) {
        const result = await response.json();
        return result.success ? result.data.is_favorited : false;
      }

      return false;
    } catch (error) {
      console.error('Error checking favorite status:', error);
      return false;
    }
  }

  /**
   * Get all favorites
   * @returns {Promise<Array>} Array of favorite job posts
   */
  async getAllFavorites() {
    await this.ensureLoaded();
    return [...this.favorites];
  }

  /**
   * Get favorite by listing ID
   * @param {string} listingId - The listing ID
   * @returns {Promise<Object|null>} The favorite object or null
   */
  async getFavoriteById(listingId) {
    await this.ensureLoaded();
    return this.favorites.find(fav => fav.listing_id === listingId) || null;
  }

  /**
   * Search favorites by query
   * @param {string} query - Search query
   * @returns {Promise<Array>} Filtered favorites
   */
  async searchFavorites(query) {
    await this.ensureLoaded();

    if (!query || query.trim() === '') {
      return [...this.favorites];
    }

    const lowerQuery = query.toLowerCase().trim();
    return this.favorites.filter(favorite =>
      favorite.title?.toLowerCase().includes(lowerQuery) ||
      favorite.description?.toLowerCase().includes(lowerQuery) ||
      favorite.category?.toLowerCase().includes(lowerQuery) ||
      favorite.subcategory?.toLowerCase().includes(lowerQuery) ||
      favorite.provider_name?.toLowerCase().includes(lowerQuery) ||
      favorite.location?.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Filter favorites by category
   * @param {string} category - Category to filter by
   * @returns {Promise<Array>} Filtered favorites
   */
  async filterByCategory(category) {
    await this.ensureLoaded();

    if (!category || category === 'all') {
      return [...this.favorites];
    }
    return this.favorites.filter(fav => fav.category === category);
  }

  /**
   * Get favorites count
   * @returns {Promise<number>} Number of favorites
   */
  async getCount() {
    try {
      const response = await authenticatedFetch('/favorites/count');

      if (response.ok) {
        const result = await response.json();
        return result.success ? result.data.total_favorites : 0;
      }

      return 0;
    } catch (error) {
      console.error('Error getting favorites count:', error);
      return 0;
    }
  }

  /**
   * Clear all favorites
   * @returns {Promise<boolean>} Success status
   */
  async clearAllFavorites() {
    try {
      // Remove all favorites one by one (no bulk delete endpoint)
      const favorites = [...this.favorites];
      let allSuccess = true;

      for (const favorite of favorites) {
        const success = await this.removeFromFavorites(favorite.listing_id);
        if (!success) {
          allSuccess = false;
        }
      }

      return allSuccess;
    } catch (error) {
      console.error('Error clearing favorites:', error);
      return false;
    }
  }

  /**
   * Synchronous check if favorite exists in local cache
   * @param {string} listingId - The listing ID to check
   * @returns {boolean} Whether the job post is favorited (from cache only)
   */
  isFavoriteSync(listingId) {
    return this.favorites.some(fav => fav.listing_id === listingId);
  }

  /**
   * Add event listener for favorites changes
   * @param {Function} callback - Callback function
   */
  addListener(callback) {
    this.listeners.push(callback);
  }

  /**
   * Remove event listener
   * @param {Function} callback - Callback function to remove
   */
  removeListener(callback) {
    this.listeners = this.listeners.filter(listener => listener !== callback);
  }

  /**
   * Notify all listeners of changes
   * @private
   */
  notifyListeners() {
    const favoritesArray = Array.isArray(this.favorites) ? [...this.favorites] : [];
    console.log('🔔 FavoritesManager: Notifying', this.listeners.length, 'listeners with', favoritesArray.length, 'favorites');
    this.listeners.forEach((callback, index) => {
      try {
        console.log('📡 Calling listener', index + 1);
        callback(favoritesArray);
      } catch (error) {
        console.error('Error in favorites listener:', error);
      }
    });
  }

  /**
   * Get categories from favorites
   * @returns {Promise<Array>} Array of unique categories
   */
  async getAvailableCategories() {
    try {
      const response = await authenticatedFetch('/favorites/categories');

      if (response.ok) {
        const result = await response.json();
        return result.success ? result.data : [];
      }

      // Fallback to local cache
      await this.ensureLoaded();
      const categories = [...new Set(this.favorites.map(fav => fav.category).filter(Boolean))];
      return categories.sort();
    } catch (error) {
      console.error('Error getting available categories:', error);
      // Fallback to local cache
      await this.ensureLoaded();
      const categories = [...new Set(this.favorites.map(fav => fav.category).filter(Boolean))];
      return categories.sort();
    }
  }

  /**
   * Sort favorites by different criteria
   * @param {string} sortBy - Sort criteria (date, title, category, price)
   * @param {string} order - Sort order (asc, desc)
   * @returns {Promise<Array>} Sorted favorites
   */
  async sortFavorites(sortBy = 'date', order = 'desc') {
    await this.ensureLoaded();
    const sorted = [...this.favorites];

    sorted.sort((a, b) => {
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

      if (valueA < valueB) return order === 'asc' ? -1 : 1;
      if (valueA > valueB) return order === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }

  /**
   * Export favorites data
   * @returns {Promise<string>} JSON string of favorites
   */
  async exportFavorites() {
    await this.ensureLoaded();
    return JSON.stringify(this.favorites, null, 2);
  }

  /**
   * Import favorites data (simplified - would need bulk import endpoint)
   * @param {string} jsonData - JSON string of favorites
   * @returns {Promise<boolean>} Success status
   */
  async importFavorites(jsonData) {
    try {
      const importedFavorites = JSON.parse(jsonData);
      if (Array.isArray(importedFavorites)) {
        // For now, just add each favorite individually
        let successCount = 0;
        for (const favorite of importedFavorites) {
          const success = await this.addToFavorites(favorite);
          if (success) successCount++;
        }
        return successCount > 0;
      }
      return false;
    } catch (error) {
      console.error('Error importing favorites:', error);
      return false;
    }
  }

  /**
   * Start auto-refresh for favorites
   * @param {Function} onFavoritesUpdate - Callback when favorites are updated
   */
  startAutoRefresh(onFavoritesUpdate) {
    if (this.refreshInterval) {
      console.log('🔄 Favorites auto-refresh already running');
      return;
    }

    console.log('🚀 Starting favorites auto-refresh every', this.refreshIntervalMs, 'ms');

    this.refreshInterval = setInterval(async () => {
      try {
        const previousFavorites = [...this.favorites];
        const updatedFavorites = await this.loadFavorites();

        // Only trigger callback if there are actual changes
        const hasChanges = this.detectChanges(previousFavorites, updatedFavorites);

        if (hasChanges) {
          console.log('🔄 Favorites auto-refresh: Changes detected, updating UI');
          // Ensure all listeners are notified of the changes
          this.notifyListeners();
          // Also call the callback if provided
          if (onFavoritesUpdate && typeof onFavoritesUpdate === 'function') {
            onFavoritesUpdate(updatedFavorites);
          }
        }
      } catch (error) {
        console.error('❌ Error during favorites auto-refresh:', error);
      }
    }, this.refreshIntervalMs);
  }

  /**
   * Stop auto-refresh for favorites
   */
  stopAutoRefresh() {
    if (this.refreshInterval) {
      console.log('🛑 Stopping favorites auto-refresh');
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  /**
   * Trigger immediate refresh (useful after user actions)
   * @param {Function} onFavoritesUpdate - Callback when favorites are updated
   */
  async triggerImmediateRefresh(onFavoritesUpdate) {
    console.log('⚡ Triggering immediate favorites refresh');
    try {
      const updatedFavorites = await this.loadFavorites();

      if (onFavoritesUpdate && typeof onFavoritesUpdate === 'function') {
        onFavoritesUpdate(updatedFavorites);
      }

      return updatedFavorites;
    } catch (error) {
      console.error('❌ Error during immediate favorites refresh:', error);
      return this.favorites;
    }
  }

  /**
   * Clean up expired favorites and get notifications
   * @returns {Promise<Object>} Cleanup result
   */
  async cleanupExpiredFavorites() {
    console.log('🧹 Cleaning up expired favorites...');
    try {
      const response = await authenticatedFetch('/favorites/cleanup-expired', {
        method: 'POST'
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          console.log('🧹 Cleanup completed:', result.data);

          // Refresh favorites after cleanup
          await this.loadFavorites();

          return {
            success: true,
            removedCount: result.data.removed_count,
            notificationsSent: result.data.notifications_sent,
            expiredFavorites: result.data.expired_favorites || []
          };
        }
      }

      return { success: false, removedCount: 0, notificationsSent: 0 };
    } catch (error) {
      console.error('❌ Error cleaning up expired favorites:', error);
      return { success: false, removedCount: 0, notificationsSent: 0 };
    }
  }

  /**
   * Start auto-refresh for favorites with integrated cleanup
   * @param {Function} onFavoritesUpdate - Callback when favorites are updated
   */
  startAutoRefresh(onFavoritesUpdate) {
    if (this.refreshInterval) {
      console.log('🔄 Favorites auto-refresh already running');
      return;
    }

    console.log('🚀 Starting favorites auto-refresh every', this.refreshIntervalMs, 'ms');

    // Track cleanup cycle (every 5 minutes = 60 cycles of 5 seconds)
    let cleanupCycle = 0;
    const cleanupInterval = 60; // Clean up every 60 cycles (5 minutes)

    this.refreshInterval = setInterval(async () => {
      try {
        // Increment cleanup cycle
        cleanupCycle++;

        // Perform cleanup every 5 minutes
        if (cleanupCycle >= cleanupInterval) {
          console.log('🧹 Auto-cleanup: Checking for expired favorites...');
          const cleanupResult = await this.cleanupExpiredFavorites();

          if (cleanupResult.success && cleanupResult.removedCount > 0) {
            console.log('🧹 Auto-cleanup: Removed', cleanupResult.removedCount, 'expired favorites');
            // Force notification of changes after cleanup
            if (onFavoritesUpdate && typeof onFavoritesUpdate === 'function') {
              onFavoritesUpdate(this.favorites);
            }
          }

          cleanupCycle = 0; // Reset cycle
        }

        // Regular refresh logic
        const previousFavorites = [...this.favorites];
        const updatedFavorites = await this.loadFavorites();

        // Only trigger callback if there are actual changes
        const hasChanges = this.detectChanges(previousFavorites, updatedFavorites);

        if (hasChanges) {
          console.log('🔄 Favorites auto-refresh: Changes detected, updating UI');
          // Ensure all listeners are notified of the changes
          this.notifyListeners();
          // Also call the callback if provided
          if (onFavoritesUpdate && typeof onFavoritesUpdate === 'function') {
            onFavoritesUpdate(updatedFavorites);
          }
        }
      } catch (error) {
        console.error('❌ Error during favorites auto-refresh:', error);
      }
    }, this.refreshIntervalMs);
  }
}

// Create singleton instance
const favoritesManager = new FavoritesManager();

export default favoritesManager;