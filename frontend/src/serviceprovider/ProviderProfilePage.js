import React, { useState, useRef, useEffect } from 'react';
import './ProviderProfile.css';

const ProviderProfilePage = ({
  user,
  dashboardData,
  dashboardService,
  onEditProfile,
  onManageSkills,
  onUploadDocuments,
  updateDashboardData
}) => {
  const [isEditingBanner, setIsEditingBanner] = useState(false);
  const [bannerColor, setBannerColor] = useState(user?.profile?.banner_color || '#f59e0b');
  const [profilePicture, setProfilePicture] = useState(user?.profile?.profile_picture || null);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);

  const fileInputRef = useRef(null);
  const bannerColorInputRef = useRef(null);

  // Update local state when user data changes
  useEffect(() => {
    if (user?.profile?.banner_color) {
      setBannerColor(user.profile.banner_color);
    }
    if (user?.profile?.profile_picture) {
      setProfilePicture(user.profile.profile_picture);
    }
  }, [user]);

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
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const apiUrl = baseUrl.includes('/api') ? `${baseUrl}/profile/upload-picture` : `${baseUrl}/api/profile/upload-picture`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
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
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const apiUrl = baseUrl.includes('/api') ? `${baseUrl}/profile/banner-color` : `${baseUrl}/api/profile/banner-color`;

      const response = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ banner_color: color })
      });

      if (!response.ok) {
        throw new Error('Failed to save banner color');
      }

      // Update dashboard data if available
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
    }
  };

  // Format full name from database fields
  const getFullName = () => {
    const firstName = user?.profile?.first_name || user?.first_name || '';
    const middleName = user?.profile?.middle_name || user?.middle_name || '';
    const lastName = user?.profile?.last_name || user?.last_name || '';

    return `${firstName} ${middleName} ${lastName}`.trim().replace(/\s+/g, ' ') || user?.full_name || user?.username;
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
    return user?.verification_status || 'unverified';
  };

  return (
    <div className="provider-profile-container">
      {/* Banner Section with Color Customization */}
      <div
        className="provider-profile-banner"
        style={{ background: `linear-gradient(135deg, ${bannerColor}, ${bannerColor}cc)` }}
      >
        <div className="provider-banner-overlay">
          <button
            className="provider-banner-customize-btn"
            onClick={() => setIsEditingBanner(!isEditingBanner)}
            title="Customize Banner Color"
          >
            🎨 Customize
          </button>

          {isEditingBanner && (
            <div className="provider-banner-color-picker">
              <div className="provider-color-picker-header">
                <h4>Choose Banner Color</h4>
                <button
                  className="provider-close-btn"
                  onClick={() => setIsEditingBanner(false)}
                >
                  ✕
                </button>
              </div>
              <div className="provider-color-presets">
                {['#f59e0b', '#d97706', '#ef4444', '#10b981', '#8b5cf6', '#3b82f6', '#14b8a6', '#f97316'].map(color => (
                  <button
                    key={color}
                    className={`provider-color-preset ${bannerColor === color ? 'active' : ''}`}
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
                className="provider-color-picker-input"
              />
            </div>
          )}
        </div>
      </div>

      {/* Profile Header */}
      <div className="provider-profile-header">
        <div className="provider-profile-avatar-section">
          <div className="provider-profile-avatar-container">
            <div className="provider-profile-avatar">
              {profilePicture ? (
                <img src={profilePicture} alt="Profile" />
              ) : (
                <div className="provider-avatar-placeholder">
                  <span>{getFullName().charAt(0).toUpperCase()}</span>
                </div>
              )}
              {isUploadingPicture && (
                <div className="provider-upload-overlay">
                  <div className="provider-upload-spinner"></div>
                </div>
              )}
            </div>
            <button
              className="provider-avatar-upload-btn"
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

        <div className="provider-profile-info-section">
          <div className="provider-profile-main-info">
            <h1 className="provider-profile-name">{getFullName()}</h1>
            <div className="provider-profile-title">
              <span className="user-type-badge provider">Service Provider</span>
              {getVerificationStatus() === 'verified' && (
                <span className="verification-badge verified">✅ Verified</span>
              )}
              {getVerificationStatus() === 'pending' && (
                <span className="verification-badge pending">⏳ Under Review</span>
              )}
            </div>
            <div className="provider-profile-meta">
              <div className="provider-meta-item">
                <span className="provider-meta-icon">📍</span>
                <span className="provider-meta-text">{getFullAddress()}</span>
              </div>
              <div className="provider-meta-item">
                <span className="provider-meta-icon">📅</span>
                <span className="provider-meta-text">
                  Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently'}
                </span>
              </div>
              <div className="provider-meta-item">
                <span className="provider-meta-icon">⭐</span>
                <span className="provider-meta-text">
                  Rating: {user?.profile?.average_rating || '4.9'}/5.0
                </span>
              </div>
            </div>

            {user?.profile?.bio && (
              <div className="provider-profile-bio">
                <p>{user.profile.bio}</p>
              </div>
            )}

            <div className="provider-profile-actions">
              <button className="provider-btn-primary" onClick={onEditProfile}>
                ✏️ Edit Profile
              </button>
              <button className="provider-btn-outline" onClick={onManageSkills}>
                ⚙️ Manage Skills
              </button>
              <button className="provider-btn-outline" onClick={onUploadDocuments}>
                📋 Documents
              </button>
            </div>
          </div>

          <div className="provider-profile-stats">
            <div className="provider-stat-card">
              <div className="provider-stat-number">{user?.profile?.total_jobs || 0}</div>
              <div className="provider-stat-label">Jobs Completed</div>
            </div>
            <div className="provider-stat-card">
              <div className="provider-stat-number">{user?.profile?.total_reviews || 0}</div>
              <div className="provider-stat-label">Reviews Received</div>
            </div>
            <div className="provider-stat-card">
              <div className="provider-stat-number">{user?.profile?.active_listings || 0}</div>
              <div className="provider-stat-label">Active Listings</div>
            </div>
            <div className="provider-stat-card">
              <div className="provider-stat-number">{dashboardData?.serviceListingCount || user?.profile?.total_job_posts || 0}</div>
              <div className="provider-stat-label">Total Job Posts</div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Content Sections */}
      <div className="provider-profile-content-scrollable">
        <div className="provider-profile-sections">
          {/* Personal Information */}
          <div className="provider-profile-section">
            <div className="provider-section-header">
              <h3>👤 Personal Information</h3>
              <button className="provider-edit-section-btn" onClick={onEditProfile}>
                Edit
              </button>
            </div>
            <div className="provider-info-grid">
              <div className="provider-info-row">
                <div className="provider-info-item">
                  <label>Full Name:</label>
                  <span>{getFullName()}</span>
                </div>
                <div className="provider-info-item">
                  <label>Email:</label>
                  <span>{user?.email}</span>
                </div>
              </div>
              <div className="provider-info-row">
                <div className="provider-info-item">
                  <label>Phone:</label>
                  <span>{user?.phone || 'Not provided'}</span>
                </div>
                <div className="provider-info-item">
                  <label>Gender:</label>
                  <span>{user?.profile?.gender ? user.profile.gender.charAt(0).toUpperCase() + user.profile.gender.slice(1) : 'Not specified'}</span>
                </div>
              </div>
              <div className="provider-info-row">
                <div className="provider-info-item">
                  <label>Birth Date:</label>
                  <span>
                    {user?.profile?.birth_date
                      ? new Date(user.profile.birth_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Not provided'}
                  </span>
                </div>
                <div className="provider-info-item">
                  <label>Website:</label>
                  <span>{user?.profile?.website || 'Not provided'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Location Information */}
          <div className="provider-profile-section">
            <div className="provider-section-header">
              <h3>📍 Location & Service Area</h3>
              <button className="provider-edit-section-btn" onClick={onEditProfile}>
                Edit
              </button>
            </div>
            <div className="provider-info-grid">
              <div className="provider-info-row">
                <div className="provider-info-item">
                  <label>Address:</label>
                  <span>{user?.profile?.address || 'Not provided'}</span>
                </div>
                <div className="provider-info-item">
                  <label>Barangay:</label>
                  <span>{user?.profile?.barangay ? `Barangay ${user.profile.barangay}` : 'Not specified'}</span>
                </div>
              </div>
              <div className="provider-info-row">
                <div className="provider-info-item">
                  <label>City:</label>
                  <span>Mati City</span>
                </div>
                <div className="provider-info-item">
                  <label>Province:</label>
                  <span>Davao Oriental</span>
                </div>
              </div>
              <div className="provider-info-row">
                <div className="provider-info-item">
                  <label>Region:</label>
                  <span>CARAGA (Region XIII)</span>
                </div>
                <div className="provider-info-item">
                  <label>Service Coverage:</label>
                  <span>Local, Regional, Remote</span>
                </div>
              </div>
            </div>
          </div>



          {/* Account Status & Verification */}
          <div className="provider-profile-section">
            <div className="provider-section-header">
              <h3>🔒 Account Status</h3>
              <button className="provider-edit-section-btn" onClick={onUploadDocuments}>
                Documents
              </button>
            </div>
            <div className="provider-verification-section">
              {getVerificationStatus() === 'verified' ? (
                <div className="provider-verification-card verified">
                  <div className="provider-verification-icon">✅</div>
                  <div className="provider-verification-info">
                    <h4>Verified Provider</h4>
                    <p>Your account has been verified and you can access all platform features.</p>
                    <div className="provider-verification-benefits">
                      <span className="provider-benefit">✓ List unlimited services</span>
                      <span className="provider-benefit">✓ Access premium clients</span>
                      <span className="provider-benefit">✓ Higher search ranking</span>
                      <span className="provider-benefit">✓ Trust badge on profile</span>
                    </div>
                  </div>
                </div>
              ) : getVerificationStatus() === 'pending' ? (
                <div className="provider-verification-card pending">
                  <div className="verification-icon">⏳</div>
                  <div className="provider-verification-info">
                    <h4>Verification Under Review</h4>
                    <p>Your verification documents are being reviewed. This usually takes 24-48 hours.</p>
                  </div>
                </div>
              ) : (
                <div className="provider-verification-card unverified">
                  <div className="verification-icon">⏳</div>
                  <div className="provider-verification-info">
                    <h4>Pending for Admin Verification</h4>
                    <p>Your account is pending for verification by the admin. This process may take 1-3 business days. You can still browse the platform but cannot offer services until verified.</p>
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

export default ProviderProfilePage;