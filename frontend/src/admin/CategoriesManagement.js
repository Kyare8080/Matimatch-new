import { useState, useEffect } from "react";
import "./CategoriesManagement.css";

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Utility function to adjust color brightness
function adjustColorBrightness(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
}

export default function CategoriesManagement() {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'add', 'edit', 'delete', 'view', 'add_subcategory', 'edit_subcategory', 'delete_subcategory'
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [formData, setFormData] = useState({
    category_name: '',
    description: '',
    color_code: '#3498db',
    is_featured: false,
    sort_order: 0
  });
  const [subcategoryFormData, setSubcategoryFormData] = useState({
    subcategory_name: '',
    description: '',
    base_price_hourly: '',
    base_price_per_service: '',
    pricing_unit: 'per_service',
    estimated_duration_hours: '',
    skill_level: 'any',
    sort_order: 0
  });

  // Form validation states
  const [formErrors, setFormErrors] = useState({});
  const [isFormValid, setIsFormValid] = useState(true);

  // Search functionality
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCategories, setFilteredCategories] = useState([]);

  // Display mode toggle
  const [isTableView, setIsTableView] = useState(false);

  // Track newly created/updated items
  const [recentlyModifiedCategory, setRecentlyModifiedCategory] = useState(null);
  const [recentlyModifiedSubcategory, setRecentlyModifiedSubcategory] = useState(null);
  const [isUpdatedCategory, setIsUpdatedCategory] = useState(false);
  const [isUpdatedSubcategory, setIsUpdatedSubcategory] = useState(false);

  // Clear form errors when modal closes
  const clearFormErrors = () => {
    setFormErrors({});
    setIsFormValid(true);
    setError('');
  };

  // Search functionality
  const handleSearch = (searchValue) => {
    setSearchTerm(searchValue);
  };

  // Filter categories based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCategories(categories);
    } else {
      const filtered = categories.filter(category =>
        category.category_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCategories(filtered);
    }
  }, [categories, searchTerm]);

  const colorOptions = [
    { value: '#3498db', name: 'Blue' },
    { value: '#e74c3c', name: 'Red' },
    { value: '#2ecc71', name: 'Green' },
    { value: '#f39c12', name: 'Orange' },
    { value: '#9b59b6', name: 'Purple' },
    { value: '#1abc9c', name: 'Teal' },
    { value: '#e67e22', name: 'Carrot' },
    { value: '#34495e', name: 'Dark Blue' },
    { value: '#e91e63', name: 'Pink' },
    { value: '#ff9800', name: 'Amber' }
  ];

  useEffect(() => {
    // Check if user is authenticated
    const token = getToken();
    setIsAuthenticated(!!token);
    fetchCategories();
  }, []);

  const getToken = () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    console.log('🎫 Retrieved token:', token ? `${token.substring(0, 20)}...` : 'No token found');
    return token;
  };

  const checkTokenValidity = async () => {
    const token = getToken();
    if (!token) {
      console.log('❌ No token found');
      setIsAuthenticated(false);
      return false;
    }

    try {
      // Test the token with a simple API call
      const response = await fetch(`${API_BASE_URL}/categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 401 || response.status === 403) {
        console.log('❌ Token is invalid or expired');
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        setIsAuthenticated(false);
        setError('Your session has expired. Please log in again as admin.');
        
        // Optionally redirect to admin login after a delay
        setTimeout(() => {
          window.location.href = '/admin/login';
        }, 3000);
        
        return false;
      }

      console.log('✅ Token is valid');
      return true;
    } catch (error) {
      console.error('❌ Error checking token validity:', error);
      return false;
    }
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Only add authorization header if token exists
      const token = getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/categories`, { headers });

      if (!response.ok) {
        throw new Error('Failed to fetch categories');
      }

      const data = await response.json();

      // Sort categories by most recently modified/created first
      const sortedCategories = data.data.sort((a, b) => {
        // First prioritize recently modified category
        if (recentlyModifiedCategory) {
          if (a.category_id === recentlyModifiedCategory) return -1;
          if (b.category_id === recentlyModifiedCategory) return 1;
        }

        // Then sort by updated_at, then by created_at (most recent first)
        const aDate = new Date(a.updated_at || a.created_at);
        const bDate = new Date(b.updated_at || b.created_at);
        return bDate - aDate;
      });

      setCategories(sortedCategories);
    } catch (error) {
      setError('Failed to load categories: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubcategories = async (categoryId) => {
    try {
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Only add authorization header if token exists
      const token = getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/categories/${categoryId}/subcategories`, { headers });

      if (!response.ok) {
        throw new Error('Failed to fetch subcategories');
      }

      const data = await response.json();

      // Sort subcategories by most recently modified/created first
      const sortedSubcategories = data.data.sort((a, b) => {
        // First prioritize recently modified subcategory
        if (recentlyModifiedSubcategory) {
          if (a.subcategory_id === recentlyModifiedSubcategory) return -1;
          if (b.subcategory_id === recentlyModifiedSubcategory) return 1;
        }

        // Then sort by updated_at, then by created_at (most recent first)
        const aDate = new Date(a.updated_at || a.created_at);
        const bDate = new Date(b.updated_at || b.created_at);
        return bDate - aDate;
      });

      setSubcategories(sortedSubcategories);
    } catch (error) {
      setError('Failed to load subcategories: ' + error.message);
    }
  };

  const handleViewCategory = async (category) => {
    setSelectedCategory(category);
    await fetchSubcategories(category.category_id);
    setModalType('view');
    setShowModal(true);
  };

  const handleViewSubcategories = async (category) => {
    setSelectedCategory(category);
    await fetchSubcategories(category.category_id);
  };

  const handleToggleActive = async (categoryId, currentStatus) => {
    console.log('🔄 Toggle category - ID:', categoryId, 'Current status:', currentStatus);
    console.log('🔐 Is authenticated:', isAuthenticated);
    console.log('🎫 Token:', getToken() ? 'Present' : 'Missing');
    
    if (!isAuthenticated) {
      setError('Please log in to modify categories');
      return;
    }

    // Check token validity before making the request
    const isValidToken = await checkTokenValidity();
    if (!isValidToken) {
      setError('Your session has expired. Please log in again.');
      return;
    }
    
    try {
      const url = `${API_BASE_URL}/categories/${categoryId}/toggle`;
      console.log('📡 Making request to:', url);
      
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${getToken()}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Response error:', errorText);
        throw new Error(`Failed to toggle category status: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Toggle response data:', data);
      
      setCategories(categories.map(cat => 
        cat.category_id === categoryId 
          ? { ...cat, is_active: data.data.is_active }
          : cat
      ));
      
      console.log('✅ Category state updated successfully');
    } catch (error) {
      console.error('❌ Toggle category error:', error);
      setError('Failed to update category status: ' + error.message);
    }
  };

  const handleToggleSubcategoryActive = async (subcategoryId, currentStatus) => {
    console.log('🔄 Toggle subcategory - ID:', subcategoryId, 'Current status:', currentStatus);
    console.log('🔐 Is authenticated:', isAuthenticated);
    console.log('🎫 Token:', getToken() ? 'Present' : 'Missing');
    
    if (!isAuthenticated) {
      setError('Please log in to modify subcategories');
      return;
    }

    // Check token validity before making the request
    const isValidToken = await checkTokenValidity();
    if (!isValidToken) {
      setError('Your session has expired. Please log in again.');
      return;
    }
    
    try {
      const url = `${API_BASE_URL}/subcategories/${subcategoryId}/toggle`;
      console.log('📡 Making subcategory request to:', url);
      
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${getToken()}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📥 Subcategory response status:', response.status);
      console.log('📥 Subcategory response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Subcategory response error:', errorText);
        throw new Error(`Failed to toggle subcategory status: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Subcategory toggle response data:', data);
      
      setSubcategories(subcategories.map(sub => 
        sub.subcategory_id === subcategoryId 
          ? { ...sub, is_active: data.data.is_active }
          : sub
      ));
      
      console.log('✅ Subcategory state updated successfully');
    } catch (error) {
      console.error('❌ Toggle subcategory error:', error);
      setError('Failed to update subcategory status: ' + error.message);
    }
  };

  const handleAddCategory = () => {
    if (!isAuthenticated) {
      setError('Please log in to add categories');
      return;
    }
    setFormData({
      category_name: '',
      description: '',
      color_code: '#3498db',
      is_featured: false,
      sort_order: categories.length
    });
    setModalType('add');
    setShowModal(true);
  };

  const handleEditCategory = (category) => {
    if (!isAuthenticated) {
      setError('Please log in to edit categories');
      return;
    }
    setFormData({
      category_name: category.category_name,
      description: category.description || '',
      color_code: category.color_code || '#3498db',
      is_featured: category.is_featured,
      sort_order: category.sort_order
    });
    setSelectedCategory(category);
    setModalType('edit');
    setShowModal(true);
  };

  const handleDeleteCategory = (category) => {
    if (!isAuthenticated) {
      setError('Please log in to delete categories');
      return;
    }
    setSelectedCategory(category);
    setModalType('delete');
    setShowModal(true);
  };

  // Subcategory handlers
  const handleAddSubcategory = () => {
    console.log('🔍 Add Subcategory Debug:', {
      isAuthenticated,
      selectedCategory: selectedCategory?.category_id,
      modalType,
      subcategoriesCount: subcategories.length
    });
    
    if (!isAuthenticated) {
      console.log('❌ Not authenticated');
      setError('Please log in to add subcategories');
      return;
    }
    
    if (!selectedCategory) {
      console.log('❌ No selected category');
      setError('Please select a category first');
      return;
    }
    
    setSubcategoryFormData({
      subcategory_name: '',
      description: '',
      base_price_hourly: '',
      base_price_per_service: '',
      pricing_unit: 'per_service',
      estimated_duration_hours: '',
      skill_level: 'any',
      sort_order: subcategories.length
    });
    setModalType('add_subcategory');
    setShowModal(true);
  };

  const handleEditSubcategory = (subcategory) => {
    if (!isAuthenticated) return;
    setSelectedSubcategory(subcategory);
    setSubcategoryFormData({
      subcategory_name: subcategory.subcategory_name,
      description: subcategory.description || '',
      base_price_hourly: subcategory.base_price_hourly || '',
      base_price_per_service: subcategory.base_price_per_service || '',
      pricing_unit: subcategory.pricing_unit || 'per_service',
      estimated_duration_hours: subcategory.estimated_duration_hours || '',
      skill_level: subcategory.skill_level || 'any',
      sort_order: subcategory.sort_order || 0
    });
    setModalType('edit_subcategory');
    setShowModal(true);
  };

  const handleViewSubcategory = async (subcategory) => {
    try {
      // Fetch complete subcategory data from the single subcategory endpoint
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Only add authorization header if token exists
      const token = getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/subcategories/${subcategory.subcategory_id}`, { headers });

      if (!response.ok) {
        throw new Error('Failed to fetch subcategory details');
      }

      const data = await response.json();
      setSelectedSubcategory(data.data); // Use the complete data from API
      setModalType('view_subcategory');
      setShowModal(true);
    } catch (error) {
      console.error('Error fetching subcategory details:', error);
      // Fallback to using the original data if API fails
      setSelectedSubcategory(subcategory);
      setModalType('view_subcategory');
      setShowModal(true);
    }
  };

  const handleBackToCategory = () => {
    setSelectedSubcategory(null);
    setModalType('view');
  };

  const showSuccessMessageWithAnimation = (message) => {
    setSuccessMessage(message);
    setShowSuccessAnimation(true);
    setTimeout(() => {
      setShowSuccessAnimation(false);
      setSuccessMessage('');
    }, 3000);
  };

  const handleCancel = () => {
    if (modalType === 'add_subcategory' || modalType === 'edit_subcategory' || modalType === 'delete_subcategory') {
      // Return to category view if canceling subcategory operations
      setModalType('view');
      setSelectedSubcategory(null);
    } else {
      // Close modal for category operations
      setShowModal(false);
      setSelectedCategory(null);
      setSelectedSubcategory(null);
    }
  };

  const handleDeleteSubcategory = (subcategory) => {
    if (!isAuthenticated) return;
    setSelectedSubcategory(subcategory);
    setModalType('delete_subcategory');
  };

  // Form validation function
  const validateSubcategoryForm = (formData) => {
    const errors = {};

    // Validate subcategory name
    if (!formData.subcategory_name || formData.subcategory_name.trim().length === 0) {
      errors.subcategory_name = 'Subcategory name is required';
    } else if (formData.subcategory_name.trim().length < 2) {
      errors.subcategory_name = 'Subcategory name must be at least 2 characters';
    } else if (formData.subcategory_name.trim().length > 100) {
      errors.subcategory_name = 'Subcategory name cannot exceed 100 characters';
    }

    // Validate estimated duration hours
    if (formData.estimated_duration_hours && formData.estimated_duration_hours !== '') {
      const duration = parseFloat(formData.estimated_duration_hours);

      if (isNaN(duration)) {
        errors.estimated_duration_hours = 'Please enter a valid number';
      } else if (duration < 0) {
        errors.estimated_duration_hours = 'Duration cannot be negative';
      } else if (duration > 99.99) {
        errors.estimated_duration_hours = 'Duration cannot exceed 99.99 hours';
      } else if (duration === 0) {
        errors.estimated_duration_hours = 'Duration must be greater than 0';
      }
    }

    // Validate pricing fields
    if (formData.base_price_hourly && formData.base_price_hourly !== '') {
      const price = parseFloat(formData.base_price_hourly);
      if (isNaN(price)) {
        errors.base_price_hourly = 'Please enter a valid price';
      } else if (price < 0) {
        errors.base_price_hourly = 'Price cannot be negative';
      }
    }

    if (formData.base_price_per_service && formData.base_price_per_service !== '') {
      const price = parseFloat(formData.base_price_per_service);
      if (isNaN(price)) {
        errors.base_price_per_service = 'Please enter a valid price';
      } else if (price < 0) {
        errors.base_price_per_service = 'Price cannot be negative';
      }
    }

    return errors;
  };

  // Validate category form including duplicate name check
  const validateCategoryForm = (formData, isEdit = false) => {
    const errors = {};

    // Validate category name
    if (!formData.category_name || formData.category_name.trim().length === 0) {
      errors.category_name = 'Category name is required';
    } else if (formData.category_name.trim().length < 2) {
      errors.category_name = 'Category name must be at least 2 characters';
    } else if (formData.category_name.trim().length > 100) {
      errors.category_name = 'Category name cannot exceed 100 characters';
    } else {
      // Check for duplicate category name
      const duplicateCategory = categories.find(category =>
        category.category_name.toLowerCase() === formData.category_name.toLowerCase() &&
        (!isEdit || category.category_id !== selectedCategory?.category_id)
      );
      if (duplicateCategory) {
        errors.category_name = 'A category with this name already exists';
      }
    }

    // Validate description (optional)
    if (formData.description && formData.description.length > 500) {
      errors.description = 'Description cannot exceed 500 characters';
    }

    return errors;
  };

  // Enhanced validateSubcategoryForm with duplicate name check
  const validateSubcategoryFormEnhanced = (formData, isEdit = false) => {
    const errors = {};

    // Validate subcategory name
    if (!formData.subcategory_name || formData.subcategory_name.trim().length === 0) {
      errors.subcategory_name = 'Subcategory name is required';
    } else if (formData.subcategory_name.trim().length < 2) {
      errors.subcategory_name = 'Subcategory name must be at least 2 characters';
    } else if (formData.subcategory_name.trim().length > 100) {
      errors.subcategory_name = 'Subcategory name cannot exceed 100 characters';
    } else {
      // Check for duplicate subcategory name within the same category
      const duplicateSubcategory = subcategories.find(subcategory =>
        subcategory.subcategory_name.toLowerCase() === formData.subcategory_name.toLowerCase() &&
        (!isEdit || subcategory.subcategory_id !== selectedSubcategory?.subcategory_id)
      );
      if (duplicateSubcategory) {
        errors.subcategory_name = 'A subcategory with this name already exists in this category';
      }
    }

    // Validate estimated duration hours
    if (formData.estimated_duration_hours && formData.estimated_duration_hours !== '') {
      const duration = parseFloat(formData.estimated_duration_hours);

      if (isNaN(duration)) {
        errors.estimated_duration_hours = 'Please enter a valid number';
      } else if (duration < 0) {
        errors.estimated_duration_hours = 'Duration cannot be negative';
      } else if (duration > 99.99) {
        errors.estimated_duration_hours = 'Duration cannot exceed 99.99 hours (database limit)';
      }
    }

    // Validate description (optional)
    if (formData.description && formData.description.length > 500) {
      errors.description = 'Description cannot exceed 500 characters';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); // Clear any previous errors

    // Validate category forms before submitting
    if (modalType === 'add' || modalType === 'edit') {
      const validationErrors = validateCategoryForm(formData, modalType === 'edit');
      if (Object.keys(validationErrors).length > 0) {
        setFormErrors(validationErrors);
        setIsFormValid(false);
        setError('Please fix the errors in the form before submitting');
        return;
      }
      setFormErrors({});
      setIsFormValid(true);
    }

    // Validate subcategory forms before submitting
    if (modalType === 'add_subcategory' || modalType === 'edit_subcategory') {
      const validationErrors = validateSubcategoryFormEnhanced(subcategoryFormData, modalType === 'edit_subcategory');
      if (Object.keys(validationErrors).length > 0) {
        setFormErrors(validationErrors);
        setIsFormValid(false);
        setError('Please fix the errors in the form before submitting');
        return;
      }
      setFormErrors({});
      setIsFormValid(true);
    }

    try {
      let response;
      let endpoint;
      let method;
      let body;
      
      if (modalType === 'add') {
        endpoint = `${API_BASE_URL}/categories`;
        method = 'POST';
        body = formData;
      } else if (modalType === 'edit') {
        endpoint = `${API_BASE_URL}/categories/${selectedCategory.category_id}`;
        method = 'PUT';
        body = formData;
      } else if (modalType === 'delete') {
        endpoint = `${API_BASE_URL}/categories/${selectedCategory.category_id}`;
        method = 'DELETE';
        body = null;
      } else if (modalType === 'add_subcategory') {
        console.log('🔍 Creating subcategory for category:', selectedCategory?.category_id);
        console.log('🔍 Subcategory form data:', subcategoryFormData);
        endpoint = `${API_BASE_URL}/categories/${selectedCategory.category_id}/subcategories`;
        method = 'POST';
        // Clean empty strings to null for decimal fields
        body = {
          ...subcategoryFormData,
          base_price_hourly: subcategoryFormData.base_price_hourly === '' ? null : subcategoryFormData.base_price_hourly,
          base_price_per_service: subcategoryFormData.base_price_per_service === '' ? null : subcategoryFormData.base_price_per_service,
          base_price_daily: subcategoryFormData.base_price_daily === '' ? null : subcategoryFormData.base_price_daily,
          estimated_duration_hours: subcategoryFormData.estimated_duration_hours === '' ? null : subcategoryFormData.estimated_duration_hours,
        };
      } else if (modalType === 'edit_subcategory') {
        endpoint = `${API_BASE_URL}/subcategories/${selectedSubcategory.subcategory_id}`;
        method = 'PUT';
        // Clean empty strings to null for decimal fields
        body = {
          ...subcategoryFormData,
          base_price_hourly: subcategoryFormData.base_price_hourly === '' ? null : subcategoryFormData.base_price_hourly,
          base_price_per_service: subcategoryFormData.base_price_per_service === '' ? null : subcategoryFormData.base_price_per_service,
          base_price_daily: subcategoryFormData.base_price_daily === '' ? null : subcategoryFormData.base_price_daily,
          estimated_duration_hours: subcategoryFormData.estimated_duration_hours === '' ? null : subcategoryFormData.estimated_duration_hours,
        };
      } else if (modalType === 'delete_subcategory') {
        endpoint = `${API_BASE_URL}/subcategories/${selectedSubcategory.subcategory_id}`;
        method = 'DELETE';
        body = null;
      }

      const token = getToken();
      console.log('API Request:', { endpoint, method, modalType });
      console.log('Using token:', token ? 'Token present' : 'No token found');
      console.log('Request body:', body);
      
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      response = await fetch(endpoint, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('API Error:', errorData);
        if (response.status === 401) {
          setError('Authentication required. Please log in to perform this action.');
          return;
        }
        throw new Error(errorData.message || 'Operation failed');
      }

      // Get response data for newly created items
      const responseData = await response.json();

      // Set recently modified items for sorting
      if (modalType === 'add') {
        // For new categories, use the returned category_id
        setRecentlyModifiedCategory(responseData.data?.category_id);
        setIsUpdatedCategory(false);
      } else if (modalType === 'edit') {
        // For edited categories, use the current category ID
        setRecentlyModifiedCategory(selectedCategory.category_id);
        setIsUpdatedCategory(true);
      } else if (modalType === 'add_subcategory') {
        // For new subcategories, use the returned subcategory_id
        setRecentlyModifiedSubcategory(responseData.data?.subcategory_id);
        setIsUpdatedSubcategory(false);
      } else if (modalType === 'edit_subcategory') {
        // For edited subcategories, use the current subcategory ID
        setRecentlyModifiedSubcategory(selectedSubcategory.subcategory_id);
        setIsUpdatedSubcategory(true);
      }

      // Refresh data based on operation type
      if (modalType.includes('subcategory')) {
        await fetchSubcategories(selectedCategory.category_id);
      }
      await fetchCategories();

      // Clear the recently modified flags after a short delay
      setTimeout(() => {
        setRecentlyModifiedCategory(null);
        setRecentlyModifiedSubcategory(null);
        setIsUpdatedCategory(false);
        setIsUpdatedSubcategory(false);
      }, 3000);

      // Show success animation and navigate appropriately
      if (modalType === 'add') {
        showSuccessMessageWithAnimation('✅ Category created successfully!');
        setShowModal(false);
        setSelectedCategory(null);
      } else if (modalType === 'edit') {
        showSuccessMessageWithAnimation('✅ Category updated successfully!');
        setShowModal(false);
        setSelectedCategory(null);
      } else if (modalType === 'delete') {
        showSuccessMessageWithAnimation('✅ Category deleted successfully!');
        setShowModal(false);
        setSelectedCategory(null);
      } else if (modalType === 'add_subcategory') {
        showSuccessMessageWithAnimation('✅ Subcategory created successfully!');
        setTimeout(() => {
          setModalType('view');
          setSelectedSubcategory(null);
        }, 1000);
      } else if (modalType === 'edit_subcategory') {
        showSuccessMessageWithAnimation('✅ Subcategory updated successfully!');
        setTimeout(() => {
          setModalType('view');
          setSelectedSubcategory(null);
        }, 1000);
      } else if (modalType === 'delete_subcategory') {
        showSuccessMessageWithAnimation('✅ Subcategory deleted successfully!');
        setTimeout(() => {
          setModalType('view');
          setSelectedSubcategory(null);
        }, 1000);
      } else {
        setShowModal(false);
        setSelectedCategory(modalType.includes('category') ? null : selectedCategory);
        setSelectedSubcategory(null);
      }
    } catch (error) {
      setError(error.message);
    }
  };

  if (loading) {
    return <div className="loading-spinner">Loading categories...</div>;
  }

  return (
    <div className="categories-management">
      <div className="categories-header">
        <div className="header-left">
          <h2>Categories Management</h2>
          {/* View Toggle Button */}
          <div className="view-toggle-container">
            <button
              className={`view-toggle-btn ${isTableView ? 'table-active' : 'card-active'}`}
              onClick={() => setIsTableView(!isTableView)}
            >
              <span className="toggle-icon">
                {isTableView ? '🗃️' : '📋'}
              </span>
              <span className="toggle-text">
                {isTableView ? 'Switch to Card View' : 'Switch to Table View'}
              </span>
            </button>
          </div>
        </div>
        <div className="header-right">
          <div className="search-container">
            <div className="search-input-wrapper">
              <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="M21 21l-4.35-4.35"></path>
              </svg>
              <input
                type="text"
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
              />
              {searchTerm && (
                <button
                  className="clear-search"
                  onClick={() => handleSearch('')}
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </div>
          {isAuthenticated ? (
            <button className="btn btn-primary" onClick={handleAddCategory}>
              + Add New Category
            </button>
          ) : (
            <div className="auth-notice">
              <span>⚠️ Log in to manage categories</span>
            </div>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Success Animation */}
      {showSuccessAnimation && (
        <div className="success-animation">
          <div className="success-popup">
            <div className="success-icon">✅</div>
            <div className="success-text">{successMessage}</div>
          </div>
        </div>
      )}

      {filteredCategories.length === 0 && searchTerm && (
        <div className="no-results">
          <div className="no-results-icon">🔍</div>
          <h3>No categories found</h3>
          <p>No categories match your search for "{searchTerm}"</p>
          <button className="btn btn-secondary" onClick={() => handleSearch('')}>
            Clear Search
          </button>
        </div>
      )}

      {/* Conditional rendering based on view mode */}
      {isTableView ? (
        /* Table View */
        <div className="categories-table-container">
          <table className="categories-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Description</th>
                <th>Subcategories</th>
                <th>Status</th>
                <th>Sort Order</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.map((category) => (
                <tr
                  key={category.category_id}
                  className={`category-row ${category.is_active ? 'active' : 'inactive'} ${
                    recentlyModifiedCategory === category.category_id ? 'recently-modified' + (isUpdatedCategory ? ' updated' : '') : ''
                  }`}
                >
                  <td>
                    <div className="category-name-cell">
                      <span className="category-name">{category.category_name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="category-description-cell">
                      {category.description || 'No description available'}
                    </span>
                  </td>
                  <td>
                    <span className="subcategory-count">
                      {category.subcategory_count}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge-table ${category.is_active ? 'active' : 'inactive'}`}>
                      <span className="status-dot"></span>
                      {category.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <span className="sort-order">{category.sort_order}</span>
                  </td>
                  <td>
                    <span className="created-date">
                      {new Date(category.created_at).toLocaleDateString()}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="table-action-btn view"
                        onClick={() => handleViewCategory(category)}
                        title="View Details & Subcategories"
                      >
                        👁️
                      </button>

                      {isAuthenticated && (
                        <>
                          <button
                            className="table-action-btn edit"
                            onClick={() => handleEditCategory(category)}
                            title="Edit Category"
                          >
                            ✏️
                          </button>

                          <button
                            className="table-action-btn delete"
                            onClick={() => handleDeleteCategory(category)}
                            title="Delete Category"
                          >
                            🗑️
                          </button>

                          <button
                            className={`table-toggle-btn ${category.is_active ? 'active' : 'inactive'}`}
                            onClick={() => handleToggleActive(category.category_id, category.is_active)}
                            title={`${category.is_active ? 'Deactivate' : 'Activate'} Category`}
                          >
                            {category.is_active ? '🔛' : '🔴'}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Card View */
        <div className="categories-grid">
          {filteredCategories.map((category) => (
            <div
              key={category.category_id}
              className={`category-card ${category.is_active ? 'active' : 'inactive'} ${
                recentlyModifiedCategory === category.category_id ? 'recently-modified' + (isUpdatedCategory ? ' updated' : '') : ''
              }`}
              style={{
                '--card-color': category.color_code || '#667eea',
                '--card-color-dark': category.color_code ? adjustColorBrightness(category.color_code, -20) : '#764ba2',
                '--card-color-light': category.color_code ? adjustColorBrightness(category.color_code, 20) : '#8b7ed8'
              }}
            >
              <div className="category-card-header">
                <h3 className="category-title">{category.category_name}</h3>
              </div>

              <div className="category-card-body">
                <p className="category-description">
                  {category.description || 'No description available'}
                </p>

                <div className="category-stats">
                  <div className="stat-group">
                    <div className="stat-item">
                      <span className="stat-icon">📁</span>
                      <div className="stat-info">
                        <span className="stat-number">{category.subcategory_count}</span>
                        <span className="stat-label">Subcategories</span>
                      </div>
                    </div>
                  </div>

                  <div className="status-container">
                    <span className={`status-badge modern ${category.is_active ? 'active' : 'inactive'}`}>
                      <span className="status-dot"></span>
                      {category.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="category-card-actions">
                <div className="primary-actions">
                  <button
                    className="cat-btn cat-view"
                    onClick={() => handleViewCategory(category)}
                    title="View Details & Subcategories"
                  >
                    View
                  </button>

                  {isAuthenticated && (
                    <>
                      <button
                        className="cat-btn cat-edit"
                        onClick={() => handleEditCategory(category)}
                        title="Edit Category"
                      >
                        Edit
                      </button>

                      <button
                        className="cat-btn cat-delete"
                        onClick={() => handleDeleteCategory(category)}
                        title="Delete Category"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>

                {isAuthenticated && (
                  <div className="toggle-container">
                    <button
                      className={`toggle-btn ${category.is_active ? 'active' : 'inactive'}`}
                      onClick={() => handleToggleActive(category.category_id, category.is_active)}
                      title={`${category.is_active ? 'Deactivate' : 'Activate'} Category`}
                    >
                      <span className="toggle-slider"></span>
                      <span className="toggle-text">{category.is_active ? 'Active' : 'Inactive'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}


      {showModal && (
        <div className="modal-overlay" onClick={() => {
          setShowModal(false);
          clearFormErrors();
        }}>
          <div className="modal enhanced-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {modalType === 'add' && '➕ Add New Category'}
                {modalType === 'edit' && '✏️ Edit Category'}
                {modalType === 'delete' && '🗑️ Delete Category'}
                {modalType === 'view' && `👁️ View: ${selectedCategory?.category_name}`}
                {modalType === 'add_subcategory' && '➕ Add Subcategory'}
                {modalType === 'edit_subcategory' && '✏️ Edit Subcategory'}
                {modalType === 'view_subcategory' && `👁️ View: ${selectedSubcategory?.subcategory_name}`}
                {modalType === 'delete_subcategory' && '🗑️ Delete Subcategory'}
              </h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  clearFormErrors();
                }}
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              {/* View Category Modal */}
              {modalType === 'view' && (
                <div className="view-modal-content">
                  <div className="category-overview">
                    <div className="category-header-info" style={{background: `linear-gradient(135deg, ${selectedCategory?.color_code || '#667eea'}, ${adjustColorBrightness(selectedCategory?.color_code || '#667eea', -20)})`}}>
                      <h2>{selectedCategory?.category_name}</h2>
                      {selectedCategory?.is_featured && <span className="featured-tag">⭐ Featured</span>}
                    </div>
                    <div className="category-details">
                      <p className="description">{selectedCategory?.description}</p>
                      <div className="details-grid">
                        <div className="detail-item">
                          <strong>Status:</strong> 
                          <span className={`status ${selectedCategory?.is_active ? 'active' : 'inactive'}`}>
                            {selectedCategory?.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="detail-item">
                          <strong>Sort Order:</strong> {selectedCategory?.sort_order}
                        </div>
                        <div className="detail-item">
                          <strong>Total Subcategories:</strong> {subcategories.length}
                        </div>
                        <div className="detail-item">
                          <strong>Created:</strong> {new Date(selectedCategory?.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="subcategories-management">
                    <div className="section-header">
                      <h3>📁 Subcategories</h3>
                      {isAuthenticated && (
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={handleAddSubcategory}
                        >
                          ➕ Add Subcategory
                        </button>
                      )}
                    </div>
                    
                    {subcategories.length > 0 ? (
                      <div className="subcategories-grid">
                        {subcategories.map((subcategory) => (
                          <div
                            key={subcategory.subcategory_id}
                            className={`subcategory-card ${subcategory.is_active ? 'active' : 'inactive'} ${
                              recentlyModifiedSubcategory === subcategory.subcategory_id ? 'recently-modified' + (isUpdatedSubcategory ? ' updated' : '') : ''
                            }`}
                          >
                            <div className="subcategory-header">
                              <h4>{subcategory.subcategory_name}</h4>
                              <span className={`status-dot ${subcategory.is_active ? 'active' : 'inactive'}`}></span>
                            </div>
                            <p className="subcategory-desc">{subcategory.description || 'No description'}</p>
                            
                            <div className="subcategory-meta">
                              {isAuthenticated && (
                                <button 
                                  className={`toggle-btn ${subcategory.is_active ? 'active' : 'inactive'}`}
                                  onClick={() => handleToggleSubcategoryActive(subcategory.subcategory_id, subcategory.is_active)}
                                  title={`${subcategory.is_active ? 'Deactivate' : 'Activate'} Subcategory`}
                                >
                                  <span className="toggle-slider"></span>
                                  <span className="toggle-text">{subcategory.is_active ? 'Active' : 'Inactive'}</span>
                                </button>
                              )}
                            </div>
                            
                            <div className="subcategory-actions">
                              <button
                                className="action-btn-sm view"
                                onClick={() => handleViewSubcategory(subcategory)}
                                title="View Details"
                              >
                                <span className="btn-text">View</span>
                              </button>
                              {isAuthenticated && (
                                <>
                                  <button
                                    className="action-btn-sm edit"
                                    onClick={() => handleEditSubcategory(subcategory)}
                                    title="Edit"
                                  >
                                    <span className="btn-text">Edit</span>
                                  </button>
                                  <button
                                    className="action-btn-sm delete"
                                    onClick={() => handleDeleteSubcategory(subcategory)}
                                    title="Delete"
                                  >
                                    <span className="btn-text">Delete</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-state">
                        <p>No subcategories found for this category.</p>
                        {isAuthenticated && (
                          <button 
                            className="btn btn-primary"
                            onClick={handleAddSubcategory}
                          >
                            Add First Subcategory
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Delete Confirmation Modals */}
              {(modalType === 'delete' || modalType === 'delete_subcategory') && (
                <div className="delete-confirmation">
                  <div className="warning-icon">⚠️</div>
                  <h4>Confirm Deletion</h4>
                  <p>
                    Are you sure you want to delete {modalType === 'delete' ? 'the category' : 'the subcategory'} 
                    <strong>
                      {modalType === 'delete' ? selectedCategory?.category_name : selectedSubcategory?.subcategory_name}
                    </strong>?
                  </p>
                  <div className="consequences">
                    {modalType === 'delete' && (
                      <p className="warning-text">
                        ⚠️ This will also delete all {subcategories.length} subcategories in this category.
                      </p>
                    )}
                    <p className="warning-text">This action cannot be undone.</p>
                  </div>
                </div>
              )}

              {/* Category Form (Add/Edit) */}
              {(modalType === 'add' || modalType === 'edit') && (
                <form onSubmit={handleSubmit} className="category-form">
                  <div className="form-group">
                    <label htmlFor="category_name">Category Name *</label>
                    <input
                      type="text"
                      id="category_name"
                      value={formData.category_name}
                      onChange={(e) => setFormData({...formData, category_name: e.target.value})}
                      required
                      placeholder="Enter category name"
                      className={formErrors.category_name ? 'error' : ''}
                    />
                    {formErrors.category_name && (
                      <div className="error-text">{formErrors.category_name}</div>
                    )}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="description">Description</label>
                    <textarea
                      id="description"
                      rows="3"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder="Brief description of this category"
                      className={formErrors.description ? 'error' : ''}
                    />
                    {formErrors.description && (
                      <div className="error-text">{formErrors.description}</div>
                    )}
                  </div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="color_code">Theme Color</label>
                      <div className="color-selector">
                        <select
                          id="color_code"
                          value={formData.color_code}
                          onChange={(e) => setFormData({...formData, color_code: e.target.value})}
                        >
                          {colorOptions.map(color => (
                            <option key={color.value} value={color.value}>
                              {color.name}
                            </option>
                          ))}
                        </select>
                        <div 
                          className="color-preview"
                          style={{ backgroundColor: formData.color_code }}
                        ></div>
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label htmlFor="sort_order">Display Order</label>
                      <input
                        type="number"
                        id="sort_order"
                        value={formData.sort_order}
                        onChange={(e) => setFormData({...formData, sort_order: parseInt(e.target.value)})}
                        min="0"
                        placeholder="0"
                      />
                    </div>
                  </div>
                  
                  <div className="form-group checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.is_featured}
                        onChange={(e) => setFormData({...formData, is_featured: e.target.checked})}
                      />
                      <span className="checkbox-custom"></span>
                      Featured Category (appears prominently)
                    </label>
                  </div>
                </form>
              )}

              {/* View Subcategory Details */}
              {modalType === 'view_subcategory' && selectedSubcategory && (
                <div className="view-modal-content minimal-subcategory-view">
                  <div className="subcategory-details">
                    
                    {/* Header */}
                    <div className="minimal-header">
                      <h3>{selectedSubcategory.subcategory_name}</h3>
                      <span className={`status-indicator ${selectedSubcategory.is_active ? 'active' : 'inactive'}`}>
                        {selectedSubcategory.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    {/* Basic Information */}
                    <div className="info-section">
                      <h4>Basic Information</h4>
                      <div className="info-grid">
                        <div className="info-row">
                          <span className="label">Subcategory ID:</span>
                          <span className="value">{selectedSubcategory.subcategory_id || 'N/A'}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Category:</span>
                          <span className="value">{selectedCategory?.category_name || 'N/A'}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Description:</span>
                          <span className="value">{selectedSubcategory.description || 'No description'}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Skill Level:</span>
                          <span className="value">{selectedSubcategory.skill_level || 'Any Level'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Pricing Information */}
                    <div className="info-section">
                      <h4>Pricing Details</h4>
                      <div className="info-grid">
                        <div className="info-row">
                          <span className="label">Pricing Unit:</span>
                          <span className="value">
                            {selectedSubcategory.pricing_unit === 'per_service' && 'Per Service'}
                            {selectedSubcategory.pricing_unit === 'hourly' && 'Hourly'}
                            {selectedSubcategory.pricing_unit === 'daily' && 'Daily'}
                            {selectedSubcategory.pricing_unit === 'negotiable' && 'Negotiable'}
                            {!selectedSubcategory.pricing_unit && 'Per Service'}
                          </span>
                        </div>
                        <div className="info-row">
                          <span className="label">Base Price (Hourly):</span>
                          <span className="value price">
                            {selectedSubcategory.base_price_hourly 
                              ? `₱${parseFloat(selectedSubcategory.base_price_hourly).toLocaleString()}` 
                              : 'Not set'
                            }
                          </span>
                        </div>
                        <div className="info-row">
                          <span className="label">Base Price (Per Service):</span>
                          <span className="value price">
                            {selectedSubcategory.base_price_per_service 
                              ? `₱${parseFloat(selectedSubcategory.base_price_per_service).toLocaleString()}` 
                              : 'Not set'
                            }
                          </span>
                        </div>
                        <div className="info-row">
                          <span className="label">Estimated Duration:</span>
                          <span className="value">
                            {selectedSubcategory.estimated_duration_hours 
                              ? `${selectedSubcategory.estimated_duration_hours} hours` 
                              : 'Not specified'
                            }
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* System Information */}
                    <div className="info-section">
                      <h4>System Details</h4>
                      <div className="info-grid">
                        <div className="info-row">
                          <span className="label">Sort Order:</span>
                          <span className="value">{selectedSubcategory.sort_order || 0}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Created:</span>
                          <span className="value">
                            {selectedSubcategory.created_at 
                              ? new Date(selectedSubcategory.created_at).toLocaleDateString()
                              : 'N/A'
                            }
                          </span>
                        </div>
                        <div className="info-row">
                          <span className="label">Last Updated:</span>
                          <span className="value">
                            {selectedSubcategory.updated_at 
                              ? new Date(selectedSubcategory.updated_at).toLocaleDateString()
                              : 'N/A'
                            }
                          </span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* Subcategory Form (Add/Edit) */}
              {(modalType === 'add_subcategory' || modalType === 'edit_subcategory') && (
                <form onSubmit={handleSubmit} className="subcategory-form">
                  <div className="form-group">
                    <label htmlFor="subcategory_name">Subcategory Name *</label>
                    <input
                      type="text"
                      id="subcategory_name"
                      value={subcategoryFormData.subcategory_name}
                      onChange={(e) => {
                        setSubcategoryFormData({...subcategoryFormData, subcategory_name: e.target.value});
                        // Clear error when user starts typing
                        if (formErrors.subcategory_name) {
                          const newErrors = {...formErrors};
                          delete newErrors.subcategory_name;
                          setFormErrors(newErrors);
                        }
                      }}
                      required
                      placeholder="Enter subcategory name"
                      className={formErrors.subcategory_name ? 'error' : ''}
                    />
                    {formErrors.subcategory_name && (
                      <span className="error-message">{formErrors.subcategory_name}</span>
                    )}
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="subcategory_description">Description</label>
                    <textarea
                      id="subcategory_description"
                      rows="3"
                      value={subcategoryFormData.description}
                      onChange={(e) => setSubcategoryFormData({...subcategoryFormData, description: e.target.value})}
                      placeholder="Describe this service type"
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="pricing_unit">Pricing Type</label>
                      <select
                        id="pricing_unit"
                        value={subcategoryFormData.pricing_unit}
                        onChange={(e) => setSubcategoryFormData({...subcategoryFormData, pricing_unit: e.target.value})}
                      >
                        <option value="per_service">Per Service</option>
                        <option value="hourly">Hourly Rate</option>
                        <option value="daily">Daily Rate</option>
                        <option value="negotiable">Negotiable</option>
                      </select>
                    </div>
                    
                    <div className="form-group">
                      <label htmlFor="skill_level">Skill Level</label>
                      <select
                        id="skill_level"
                        value={subcategoryFormData.skill_level}
                        onChange={(e) => setSubcategoryFormData({...subcategoryFormData, skill_level: e.target.value})}
                      >
                        <option value="any">Any Level</option>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="expert">Expert</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    {subcategoryFormData.pricing_unit !== 'negotiable' && (
                      <div className="form-group">
                        <label htmlFor="base_price">
                          Base Price (₱) 
                          {subcategoryFormData.pricing_unit === 'hourly' && ' /hour'}
                          {subcategoryFormData.pricing_unit === 'daily' && ' /day'}
                        </label>
                        <input
                          type="number"
                          id="base_price"
                          step="0.01"
                          min="0"
                          value={subcategoryFormData.pricing_unit === 'hourly'
                            ? subcategoryFormData.base_price_hourly
                            : subcategoryFormData.base_price_per_service}
                          onChange={(e) => {
                            const fieldName = subcategoryFormData.pricing_unit === 'hourly'
                              ? 'base_price_hourly'
                              : 'base_price_per_service';

                            if (subcategoryFormData.pricing_unit === 'hourly') {
                              setSubcategoryFormData({...subcategoryFormData, base_price_hourly: e.target.value});
                            } else {
                              setSubcategoryFormData({...subcategoryFormData, base_price_per_service: e.target.value});
                            }

                            // Clear error when user starts typing
                            if (formErrors[fieldName]) {
                              const newErrors = {...formErrors};
                              delete newErrors[fieldName];
                              setFormErrors(newErrors);
                            }
                          }}
                          placeholder="0.00"
                          className={
                            (subcategoryFormData.pricing_unit === 'hourly' && formErrors.base_price_hourly) ||
                            (subcategoryFormData.pricing_unit !== 'hourly' && formErrors.base_price_per_service)
                              ? 'error' : ''
                          }
                        />
                        {subcategoryFormData.pricing_unit === 'hourly' && formErrors.base_price_hourly && (
                          <span className="error-message">{formErrors.base_price_hourly}</span>
                        )}
                        {subcategoryFormData.pricing_unit !== 'hourly' && formErrors.base_price_per_service && (
                          <span className="error-message">{formErrors.base_price_per_service}</span>
                        )}
                      </div>
                    )}
                    
                    <div className="form-group">
                      <label htmlFor="duration">Estimated Duration (hours)</label>
                      <input
                        type="number"
                        id="duration"
                        step="0.25"
                        min="0"
                        max="99.99"
                        value={subcategoryFormData.estimated_duration_hours}
                        onChange={(e) => {
                          setSubcategoryFormData({...subcategoryFormData, estimated_duration_hours: e.target.value});
                          // Clear error when user starts typing
                          if (formErrors.estimated_duration_hours) {
                            const newErrors = {...formErrors};
                            delete newErrors.estimated_duration_hours;
                            setFormErrors(newErrors);
                          }
                        }}
                        placeholder="2.5"
                        className={formErrors.estimated_duration_hours ? 'error' : ''}
                      />
                      {formErrors.estimated_duration_hours && (
                        <span className="error-message">{formErrors.estimated_duration_hours}</span>
                      )}
                      <small className="form-hint">Maximum: 99.99 hours</small>
                    </div>
                  </div>
                </form>
              )}
            </div>
            
            <div className="modal-footer">
              {modalType === 'view_subcategory' ? (
                <button 
                  className="btn btn-primary"
                  onClick={handleBackToCategory}
                >
                  ← Back to Category
                </button>
              ) : (
                <>
                  <button 
                    className="btn btn-secondary"
                    onClick={handleCancel}
                  >
                    {modalType === 'view' ? 'Close' : 'Cancel'}
                  </button>
                  
                  {modalType !== 'view' && (
                    <button 
                      className={`btn ${(modalType === 'delete' || modalType === 'delete_subcategory') ? 'btn-danger' : 'btn-primary'}`}
                      onClick={handleSubmit}
                    >
                      {modalType === 'add' && 'Create Category'}
                      {modalType === 'edit' && 'Update Category'}
                      {modalType === 'delete' && 'Delete Category'}
                      {modalType === 'add_subcategory' && 'Add Subcategory'}
                      {modalType === 'edit_subcategory' && 'Update Subcategory'}
                      {modalType === 'delete_subcategory' && 'Delete Subcategory'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}