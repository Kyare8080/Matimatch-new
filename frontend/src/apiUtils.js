// API configuration and utility functions
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Debug log to verify the URL
console.log('🔗 API_BASE_URL:', API_BASE_URL);

// Get authentication token from storage
export const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

// Get user data from storage
export const getUser = () => {
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// Clear authentication data
export const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
};

// Authenticated fetch wrapper
export const authenticatedFetch = async (endpoint, options = {}) => {
  const token = getToken();
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  
  // Handle unauthorized responses
  if (response.status === 401) {
    clearAuth();
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  return response;
};

// API endpoints
export const API_ENDPOINTS = {
  // Authentication
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  LOGOUT: '/auth/logout',
  PROFILE: '/auth/profile',
  VERIFY_TOKEN: '/auth/verify-token',
  CHANGE_PASSWORD: '/auth/change-password',
  
  // Services
  SERVICES: '/services',
  RECOMMENDED_SERVICES: '/services/recommended',
  SEARCH_SERVICES: '/services/search',
  SERVICE_DETAILS: (id) => `/services/${id}`,
  
  // Provider endpoints
  PROVIDER_LISTINGS: '/provider/listings',
  PROVIDER_STATS: '/provider/stats',
  CREATE_LISTING: '/provider/listings',
  UPDATE_LISTING: (id) => `/provider/listings/${id}`,
  DELETE_LISTING: (id) => `/provider/listings/${id}`,
  
  // Bookings
  BOOKINGS: '/bookings',
  RECENT_BOOKINGS: '/bookings/recent',
  BOOKING_DETAILS: (id) => `/bookings/${id}`,
  CREATE_BOOKING: '/bookings',
  UPDATE_BOOKING: (id) => `/bookings/${id}`,
  
  // Messages
  MESSAGES: '/messages',
  START_CONVERSATION: '/messages/start',
  SEND_MESSAGE: '/messages/send',
  
  // Reviews
  REVIEWS: '/reviews',
  CREATE_REVIEW: '/reviews',
  
  // Notifications
  NOTIFICATIONS: '/notifications',
  MARK_READ: '/notifications/mark-read',
};

// Common API functions
export const apiService = {
  // Authentication
  login: async (credentials) => {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.LOGIN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return response.json();
  },

  register: async (userData) => {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.REGISTER}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    return response.json();
  },

  logout: async () => {
    try {
      await authenticatedFetch(API_ENDPOINTS.LOGOUT, { method: 'POST' });
    } finally {
      clearAuth();
    }
  },

  // User profile
  getUserProfile: async () => {
    const response = await authenticatedFetch(API_ENDPOINTS.PROFILE);
    return response.json();
  },

  updateUserProfile: async (profileData) => {
    const response = await authenticatedFetch(API_ENDPOINTS.PROFILE, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
    return response.json();
  },

  changePassword: async (passwordData) => {
    const response = await authenticatedFetch(API_ENDPOINTS.CHANGE_PASSWORD, {
      method: 'PUT',
      body: JSON.stringify(passwordData),
    });
    return response.json();
  },

  verifyToken: async () => {
    const response = await authenticatedFetch(API_ENDPOINTS.VERIFY_TOKEN);
    return response.json();
  },

  // Services
  getRecommendedServices: async () => {
    const response = await authenticatedFetch(API_ENDPOINTS.RECOMMENDED_SERVICES);
    return response.json();
  },

  searchServices: async (query, filters = {}) => {
    const params = new URLSearchParams({ q: query, ...filters });
    const response = await authenticatedFetch(`${API_ENDPOINTS.SEARCH_SERVICES}?${params}`);
    return response.json();
  },

  // Provider functions
  getProviderListings: async () => {
    const response = await authenticatedFetch(API_ENDPOINTS.PROVIDER_LISTINGS);
    return response.json();
  },

  getProviderStats: async () => {
    const response = await authenticatedFetch(API_ENDPOINTS.PROVIDER_STATS);
    return response.json();
  },

  createListing: async (listingData) => {
    const response = await authenticatedFetch(API_ENDPOINTS.CREATE_LISTING, {
      method: 'POST',
      body: JSON.stringify(listingData),
    });
    return response.json();
  },

  // Bookings
  getRecentBookings: async () => {
    const response = await authenticatedFetch(API_ENDPOINTS.RECENT_BOOKINGS);
    return response.json();
  },

  createBooking: async (bookingData) => {
    const response = await authenticatedFetch(API_ENDPOINTS.CREATE_BOOKING, {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
    return response.json();
  },
};

// Error handling utility
export const handleApiError = (error, setError) => {
  console.error('API Error:', error);
  if (error.message === 'Unauthorized') {
    setError('Session expired. Please login again.');
  } else if (error.name === 'TypeError') {
    setError('Network error. Please check your connection.');
  } else {
    setError(error.message || 'An unexpected error occurred.');
  }
};