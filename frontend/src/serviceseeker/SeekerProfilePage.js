import React, { useState, useRef, useEffect } from 'react';
import './SeekerProfile.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const SeekerProfilePage = ({
  user,
  dashboardData,
  dashboardService,
  onEditProfile,
  onManageSkills,
  onUploadDocuments,
  updateDashboardData
}) => {
  const [isEditingBanner, setIsEditingBanner] = useState(false);
  const [bannerColor, setBannerColor] = useState(user?.profile?.banner_color || '#3b82f6');
  const [profilePicture, setProfilePicture] = useState(user?.profile?.profile_picture || null);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);

  // Service preferences state
  const [userServicePreferencesWithRatings, setUserServicePreferencesWithRatings] = useState({});
  const [preferencesLoading, setPreferencesLoading] = useState(true);

  const fileInputRef = useRef(null);
  const bannerColorInputRef = useRef(null);

  // Check token validity and debug favorites data on component mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    console.log('🔍 Profile Component Token Check:');
    console.log('   Token exists:', !!token);

    if (token) {
      try {
        // Parse JWT manually to check expiration
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Math.floor(Date.now() / 1000);
        const isExpired = payload.exp < currentTime;

        console.log('   Token expires:', new Date(payload.exp * 1000).toLocaleString());
        console.log('   Current time:', new Date().toLocaleString());
        console.log('   Is expired:', isExpired);
        console.log('   User ID in token:', payload.user_id);
        console.log('   Email in token:', payload.email);

        if (isExpired) {
          console.log('⚠️ Token is expired! You may need to login again.');
        }
      } catch (error) {
        console.log('❌ Error parsing token:', error.message);
      }
    }

    // Debug favorites data
    console.log('🔍 Profile Component Favorites Debug:');
    console.log('   Dashboard data exists:', !!dashboardData);
    console.log('   Dashboard favorites exists:', !!dashboardData?.favorites);
    console.log('   Dashboard favorites length:', dashboardData?.favorites?.length || 0);
    console.log('   Dashboard favorites array:', dashboardData?.favorites);
  }, [dashboardData]);

  // Update local state when user data changes
  useEffect(() => {
    if (user?.profile?.banner_color) {
      setBannerColor(user.profile.banner_color);
    }
    if (user?.profile?.profile_picture) {
      setProfilePicture(user.profile.profile_picture);
    }

    // Debug user data changes
    console.log('🔧 SeekerProfilePage - User data changed:', {
      hasUser: !!user,
      hasProfile: !!user?.profile,
      hasServicePreferences: !!user?.profile?.service_preferences,
      servicePreferencesType: typeof user?.profile?.service_preferences,
      servicePreferencesData: user?.profile?.service_preferences
    });
  }, [user]);

  // Fetch user's service preferences from new API
  const fetchUserServicePreferences = async () => {
    try {
      setPreferencesLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/service-preferences`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🎯 Service preferences from API:', data);

        if (data.success && data.data.categories) {
          const result = {};

          // Process each category
          data.data.categories.forEach(category => {
            if (category.subcategories && category.subcategories.length > 0) {
              result[category.category_name] = category.subcategories.map(subcategory => ({
                name: subcategory.subcategory_name,
                ...generateDummyRating(subcategory.subcategory_name)
              }));
            }
          });

          setUserServicePreferencesWithRatings(result);
          console.log('🎯 Processed service preferences:', result);
        }
      } else {
        console.log('Failed to fetch service preferences');
        setUserServicePreferencesWithRatings({});
      }
    } catch (error) {
      console.error('Error fetching service preferences:', error);
      setUserServicePreferencesWithRatings({});
    } finally {
      setPreferencesLoading(false);
    }
  };

  // Create dummy ratings data for any subcategory
  const generateDummyRating = (subcategoryName) => {
    // Generate consistent but varied dummy data based on subcategory name
    const hash = subcategoryName.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);

    const ratings = [4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9];
    const reviewCounts = [45, 67, 89, 112, 134, 156, 189, 203, 245];
    const prices = [
      "₱150-300/hr", "₱200-400/hr", "₱250-500/hr", "₱300-600/hr",
      "₱350-700/hr", "₱400-800/hr", "₱500-1000/hr", "₱600-1200/hr"
    ];

    return {
      rating: ratings[Math.abs(hash) % ratings.length],
      reviews: reviewCounts[Math.abs(hash) % reviewCounts.length],
      price: prices[Math.abs(hash) % prices.length]
    };
  };

  // Load service preferences on component mount
  useEffect(() => {
    fetchUserServicePreferences();
  }, []);

  // Function to refresh preferences (can be called when preferences are updated)
  window.refreshServicePreferences = fetchUserServicePreferences;

  // Handle profile picture upload
  const handleProfilePictureUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    if (file.size > maxSize) {
      alert('File size must be less than 5MB');
      return;
    }

    setIsUploadingPicture(true);

    try {
      const formData = new FormData();
      formData.append('profilePicture', file);

      const token = localStorage.getItem('token');
      console.log('🔑 Token exists:', !!token);
      console.log('🔑 Token length:', token ? token.length : 0);
      console.log('🔑 Token preview:', token ? `${token.substring(0, 20)}...${token.substring(token.length - 20)}` : 'null');

      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      // Avoid double /api/ in the URL
      const apiUrl = baseUrl.includes('/api') ? `${baseUrl}/profile/upload-picture` : `${baseUrl}/api/profile/upload-picture`;
      console.log('🔗 Profile picture API URL:', apiUrl);
      console.log('🔗 Base URL:', baseUrl);
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      console.log('Profile picture response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Profile picture uploaded successfully:', data);
        setProfilePicture(data.profilePictureUrl);

        // Update dashboard data if available
        if (updateDashboardData) {
          updateDashboardData(prev => ({
            ...prev,
            user: {
              ...prev.user,
              profile: {
                ...prev.user?.profile,
                profile_picture: data.profilePictureUrl
              }
            }
          }));
        }
      } else {
        const errorData = await response.text();
        console.error('Profile picture response error:', errorData);
        console.error('Profile picture response headers:', Object.fromEntries(response.headers.entries()));
        throw new Error(`Failed to upload profile picture: ${response.status} - ${errorData}`);
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      alert('Failed to upload profile picture. Please try again.');
    } finally {
      setIsUploadingPicture(false);
    }
  };

  // Handle banner color change
  const handleBannerColorChange = async (color) => {
    setBannerColor(color);
    try {
      const token = localStorage.getItem('token');
      console.log('🔑 Token exists:', !!token);
      console.log('🔑 Token length:', token ? token.length : 0);
      console.log('🔑 Token preview:', token ? `${token.substring(0, 20)}...${token.substring(token.length - 20)}` : 'null');

      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      // Avoid double /api/ in the URL
      const apiUrl = baseUrl.includes('/api') ? `${baseUrl}/profile/banner-color` : `${baseUrl}/api/profile/banner-color`;
      console.log('🔗 Banner color API URL:', apiUrl);
      console.log('🔗 Base URL:', baseUrl);
      const response = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bannerColor: color })
      });

      console.log('Banner color response status:', response.status);

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Banner color response error:', errorData);
        console.error('Banner color response headers:', Object.fromEntries(response.headers.entries()));
        throw new Error(`Failed to update banner color: ${response.status} - ${errorData}`);
      }

      const result = await response.json();
      console.log('Banner color updated successfully:', result);

      // Update user data if available
      if (updateDashboardData) {
        updateDashboardData(prev => ({
          ...prev,
          user: {
            ...prev.user,
            profile: {
              ...prev.user?.profile,
              banner_color: color
            }
          }
        }));
      }

    } catch (error) {
      console.error('Error updating banner color:', error);
      alert('Failed to update banner color. Please try again.');
      // Revert color on error
      setBannerColor(user?.profile?.banner_color || '#3b82f6');
    }
  };

  // Format full name from database fields
  const getFullName = () => {
    console.log('🔍 Profile Name Debug - User object:', user);
    console.log('🔍 Profile Name Debug - User profile:', user?.profile);
    console.log('🔍 Profile Name Debug - First name:', user?.profile?.first_name);
    console.log('🔍 Profile Name Debug - Last name:', user?.profile?.last_name);

    const firstName = user?.profile?.first_name || user?.first_name || '';
    const middleName = user?.profile?.middle_name || user?.middle_name || '';
    const lastName = user?.profile?.last_name || user?.last_name || '';

    const fullName = `${firstName} ${middleName} ${lastName}`.trim().replace(/\s+/g, ' ') || user?.full_name || user?.username;
    console.log('🔍 Profile Name Debug - Final name:', fullName);

    return fullName;
  };

  // Format address from database fields
  const getFullAddress = () => {
    const address = user?.profile?.address || '';
    const barangay = user?.profile?.barangay || '';
    const city = user?.profile?.city || 'Mati City';
    const province = user?.profile?.province || 'Davao Oriental';

    const parts = [];
    if (address) parts.push(address);
    if (barangay) parts.push(`Brgy. ${barangay}`);
    parts.push(city);
    if (province !== 'Davao Oriental') parts.push(province);

    return parts.join(', ');
  };

  // Get verification status
  const getVerificationStatus = () => {
    return user?.is_verified ? 'verified' : 'unverified';
  };

  return (
    <div className="seeker-profile-container">
      {/* Banner Section with Color Customization */}
      <div
        className="seeker-profile-banner"
        style={{ background: `linear-gradient(135deg, ${bannerColor}, ${bannerColor}cc)` }}
      >
        <div className="seeker-banner-overlay">
          <button
            className="seeker-banner-customize-btn"
            onClick={() => setIsEditingBanner(!isEditingBanner)}
            title="Customize Banner Color"
          >
            🎨 Customize
          </button>

          {isEditingBanner && (
            <div className="seeker-banner-color-picker">
              <div className="color-picker-header">
                <h4>Choose Banner Color</h4>
                <button
                  className="seeker-close-btn"
                  onClick={() => setIsEditingBanner(false)}
                >
                  ✕
                </button>
              </div>
              <div className="color-presets">
                {['#3b82f6', '#ef4444', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#14b8a6', '#f97316'].map(color => (
                  <button
                    key={color}
                    className={`color-preset ${bannerColor === color ? 'active' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => handleBannerColorChange(color)}
                  />
                ))}
              </div>
              <input
                ref={bannerColorInputRef}
                type="color"
                value={bannerColor}
                onChange={(e) => handleBannerColorChange(e.target.value)}
                className="color-picker-input"
              />
            </div>
          )}
        </div>
      </div>

      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-avatar-section">
          <div className="profile-avatar-container">
            <div className="profile-avatar">
              {profilePicture ? (
                <img src={profilePicture} alt="Profile" />
              ) : (
                <div className="avatar-placeholder">
                  <span>{getFullName().charAt(0).toUpperCase()}</span>
                </div>
              )}
              {isUploadingPicture && (
                <div className="upload-overlay">
                  <div className="upload-spinner"></div>
                </div>
              )}
            </div>
            <button
              className="avatar-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPicture}
              title="Change Profile Picture"
            >
              📷
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleProfilePictureUpload}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        <div className="profile-info-section">
          <div className="profile-main-info">
            <h1 className="main-info-profile-name">{getFullName()}</h1>
            <div className="profile-title">
              <span className="user-type-badge seeker">Service Seeker</span>
              {getVerificationStatus() === 'verified' && (
                <span className="verification-badge verified">✅ Verified</span>
              )}
            </div>
            <div className="profile-meta">
              <div className="meta-item">
                <span className="meta-icon">📍</span>
                <span className="meta-text">{getFullAddress()}</span>
              </div>
              <div className="meta-item">
                <span className="meta-icon">📅</span>
                <span className="meta-text">
                  Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently'}
                </span>
              </div>
              <div className="meta-item">
                <span className="meta-icon">📊</span>
                <span className="meta-text">
                  Trust Score: {user?.profile?.trust_score || 100}/100
                </span>
              </div>
            </div>

            {user?.profile?.bio && (
              <div className="profile-bio">
                <p>{user.profile.bio}</p>
              </div>
            )}

            <div className="seeker-profile-actions">
              <button className="btn-primary" onClick={onEditProfile}>
                ✏️ Edit Profile
              </button>
              <button className="btn-outline" onClick={onManageSkills}>
                🛠️ Manage Skills
              </button>
              <button className="btn-outline" onClick={onUploadDocuments}>
                📋 Documents
              </button>
            </div>
          </div>

          <div className="profile-stats">
            <div className="stat-card">
              <div className="stat-number">{user?.profile?.total_bookings || 0}</div>
              <div className="stat-label">Services Booked</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{user?.profile?.total_reviews || 0}</div>
              <div className="stat-label">Reviews Given</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                {(() => {
                  const favoritesCount = dashboardData.favorites?.length || 0;
                  console.log('📊 Rendering favorites count in profile stats:', favoritesCount);
                  return favoritesCount;
                })()}
              </div>
              <div className="stat-label">Favorites</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{user?.profile?.average_rating || '5.0'}</div>
              <div className="stat-label">Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Content Sections */}
      <div className="profile-content">
        <div className="profile-sections">
          {/* Personal Information */}
          <div className="profile-section personal-info-section">
            <div className="seeker-section-header">
              <h3>👤 Personal Information</h3>
              <button className="seeker-edit-section-btn" onClick={onEditProfile}>
                Edit
              </button>
            </div>
            <div className="info-grid">
              <div className="info-row">
                <div className="info-item">
                  <label>Full Name:</label>
                  <span>{getFullName()}</span>
                </div>
                <div className="info-item">
                  <label>Email:</label>
                  <span>{user?.email}</span>
                </div>
              </div>
              <div className="info-row">
                <div className="info-item">
                  <label>Phone:</label>
                  <span>{user?.phone || 'Not provided'}</span>
                </div>
                <div className="info-item">
                  <label>Gender:</label>
                  <span>{user?.profile?.gender ? user.profile.gender.charAt(0).toUpperCase() + user.profile.gender.slice(1) : 'Not specified'}</span>
                </div>
              </div>
              <div className="info-row">
                <div className="info-item">
                  <label>Birth Date:</label>
                  <span>
                    {user?.profile?.birth_date
                      ? new Date(user.profile.birth_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Not provided'
                    }
                  </span>
                </div>
                <div className="info-item">
                  <label>Address:</label>
                  <span>{getFullAddress()}</span>
                </div>
              </div>
            </div>
          </div>



          {/* Service Preferences */}
          <div className="profile-section service-preferences-section">
            <div className="seeker-section-header">
              <h3>🎯 Service Preferences</h3>
              <button className="seeker-edit-section-btn" onClick={onManageSkills}>
                Manage
              </button>
            </div>
            <div className="preferences-content">
              {(() => {
                // Get service preferences from user profile
                console.log('🔍 Service Preferences Debug - User object:', user);
                console.log('🔍 Service Preferences Debug - User profile:', user?.profile);
                console.log('🔍 Service Preferences Debug - service_preferences:', user?.profile?.service_preferences);
                console.log('🔍 Service Preferences Debug - TIMESTAMP:', new Date().toISOString());
                console.log('🔍 Service Preferences Debug - Raw service_preferences type:', typeof user?.profile?.service_preferences);

                // Check if user object has any service preferences data anywhere
                console.log('🔍 Service Preferences Debug - Checking all possible locations:');
                console.log('  - user.service_preferences:', user?.service_preferences);
                console.log('  - user.profile.service_preferences:', user?.profile?.service_preferences);
                console.log('  - user.profile keys:', user?.profile ? Object.keys(user.profile) : 'no profile');

                const servicePreferences = user?.profile?.service_preferences || {};
                const skills = servicePreferences.skills || [];
                const preferences = servicePreferences.preferences || [];
                const subcategories = servicePreferences.subcategories || {};

                console.log('🔍 Service Preferences Debug - skills:', skills);
                console.log('🔍 Service Preferences Debug - preferences:', preferences);
                console.log('🔍 Service Preferences Debug - subcategories:', subcategories);

                // Remove the early return - let the new logic handle empty states

                // Get user's actual service preferences from database
                console.log('🔍 User service_preferences raw data:', user?.profile?.service_preferences);
                console.log('🔍 Full user object:', user);
                console.log('🔍 User profile object:', user?.profile);

                // Service preferences are now handled at component level

                console.log('🔧 DEBUG - userServicePreferencesWithRatings result:', userServicePreferencesWithRatings);
                console.log('🔧 DEBUG - Object keys length:', Object.keys(userServicePreferencesWithRatings).length);

                // Generate star rating display
                const generateStars = (rating) => {
                  const fullStars = Math.floor(rating);
                  const hasHalfStar = rating % 1 !== 0;
                  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

                  return (
                    <div className="star-rating">
                      {'★'.repeat(fullStars)}
                      {hasHalfStar && '☆'}
                      {'☆'.repeat(emptyStars)}
                      <span className="rating-number">({rating})</span>
                    </div>
                  );
                };

                // Category icons mapping
                const getCategoryIcon = (categoryName) => {
                  const iconMap = {
                    "Home Services": "🏠",
                    "Beauty & Wellness": "💅",
                    "Beauty and Wellness": "💅",
                    "Technology": "💻",
                    "Education": "📚",
                    "Automotive": "🚗",
                    "Health & Fitness": "💪",
                    "Health and Fitness": "💪",
                    "Pet Services": "🐕",
                    "Event Services": "🎉",
                    "Legal Services": "⚖️",
                    "Business Services": "💼",
                    "Creative Services": "🎨",
                    "Delivery Services": "🚚",
                    "Cleaning Services": "🧽",
                    "Repair Services": "🔧",
                    "Skilled Labor & Construction": "🔨",
                    "Construction": "🏗️",
                    "Labor": "👷"
                  };
                  return iconMap[categoryName] || "🔹";
                };

                // Check if user has any selected subcategories
                const hasUserPreferences = Object.keys(userServicePreferencesWithRatings).length > 0;

                console.log('🔧 DISPLAY DEBUG - hasUserPreferences:', hasUserPreferences);
                console.log('🔧 DISPLAY DEBUG - preferencesLoading:', preferencesLoading);
                console.log('🔧 DISPLAY DEBUG - userServicePreferencesWithRatings:', userServicePreferencesWithRatings);

                return (
                  <div className="preferences-display">
                    {preferencesLoading ? (
                      <div className="preferences-loading">
                        <div className="loading-spinner">⏳</div>
                        <p>Loading service preferences...</p>
                      </div>
                    ) : hasUserPreferences ? (
                      <>
                        {/* Display User's Selected Service Preferences with Cards */}
                        <div className="service-preferences-grid">
                          {Object.entries(userServicePreferencesWithRatings).map(([category, services], categoryIndex) => {
                            console.log(`🔧 RENDERING - Category: "${category}" with ${services.length} services:`, services);
                            return (
                            <div key={categoryIndex} className="preference-category-section">
                              <h4 className="preference-category-title">
                                <span className="category-icon">
                                  {getCategoryIcon(category)}
                                </span>
                                {category}
                              </h4>
                              <div className="service-cards-container">
                                {services.map((service, serviceIndex) => (
                                  <div key={serviceIndex} className="service-preference-card-small">
                                    <div className="service-card-content">
                                      <h5 className="service-name-small">{service.name}</h5>
                                      <div className="service-rating-small">
                                        {generateStars(service.rating)}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            );
                          })}
                        </div>

                        {/* Display additional user preferences if they exist */}
                        {(skills.length > 0 || preferences.length > 0) && (
                          <div className="user-preferences-section">
                            <h4 className="preference-group-title">🎯 Additional Preferences</h4>

                            {/* Skills Section */}
                            {skills.length > 0 && (
                              <div className="preference-group">
                                <h5 className="preference-sub-title">💼 Skills</h5>
                                <div className="preferences-tags">
                                  {skills.map((skill, index) => (
                                    <span key={index} className="pref-tag skill-tag">{skill}</span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* General Preferences Section */}
                            {preferences.length > 0 && (
                              <div className="preference-group">
                                <h5 className="preference-sub-title">⭐ Other Preferences</h5>
                                <div className="preferences-tags">
                                  {preferences.map((pref, index) => (
                                    <span key={index} className="pref-tag preference-tag">{pref}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      /* Show empty state when no subcategories are selected */
                      <div className="preferences-empty">
                        <div className="empty-icon">🎯</div>
                        <div className="empty-message">
                          <h4>No service preferences selected</h4>
                          <p>Choose your preferred service categories and subcategories to see them displayed here with ratings and pricing information.</p>
                          <button className="btn-primary" onClick={onManageSkills}>
                            Select Service Preferences
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="profile-section recent-activity-section">
            <div className="seeker-section-header">
              <h3>📋 Recent Activity</h3>
            </div>
            <div className="recent-activity">
              {dashboardData.bookings && dashboardData.bookings.length > 0 ? (
                <div className="activity-list">
                  {dashboardData.bookings.slice(0, 5).map((booking, index) => (
                    <div key={index} className="activity-list-item">
                      <div className="activity-list-icon">🛍️</div>
                      <div className="activity-list-content">
                        <div className="activity-list-title">{booking.service_title}</div>
                        <div className="activity-list-meta">
                          {booking.provider_name} • {booking.date} • {booking.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="activity-empty">
                  <div className="empty-icon">📋</div>
                  <div className="empty-message">
                    <h4>No recent activity</h4>
                    <p>Your recent bookings and activities will appear here</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeekerProfilePage;