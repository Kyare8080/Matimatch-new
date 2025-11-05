import React, { useState, useEffect } from 'react';
import './ProfileEdit.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// All barangays in Mati City, Davao Oriental
const MATI_CITY_BARANGAYS = [
  'Badas', 'Bicu', 'Boso', 'Cabuaya', 'Central', 'Culasian', 'Dahican', 
  'Dawan', 'Don Enrique Lopez', 'Don Martin Marundan', 'Don Salvador Lopez Sr.', 
  'Lawigan', 'Libudon', 'Luban', 'Matiao', 'Mayo', 'Sainz', 'Tagabakid', 
  'Tagbinonga', 'Taguibo', 'Tamisan', 'Tres de Mayo'
];

export default function ProfileEdit({ user, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    phone: '',
    birth_date: '',
    gender: '',
    address: '',
    barangay: '',
    bio: '',
    website: '',
    specialization: '',
    experience_level: '',
    hourly_rate: '',
    availability: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.profile?.first_name || '',
        middle_name: user.profile?.middle_name || '',
        last_name: user.profile?.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        birth_date: user.profile?.birth_date ? user.profile.birth_date.split('T')[0] : '',
        gender: user.profile?.gender || '',
        address: user.profile?.address || '',
        barangay: user.profile?.barangay || '',
        bio: user.profile?.bio || '',
        website: user.profile?.website || '',
        specialization: user.profile?.specialization || '',
        experience_level: user.profile?.experience_level || '',
        hourly_rate: user.profile?.hourly_rate || '',
        availability: user.profile?.availability || ''
      });
    }
  }, [user]);

  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const updatedUser = await response.json();
        onSave(updatedUser);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setError('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isServiceProvider = user?.user_type === 'service_provider';

  return (
    <div className="profile-edit-modal">
      <div className="profile-edit-content">
        <div className="profile-edit-header">
          <h2>Edit Profile</h2>
          <button className="close-btn" onClick={onCancel}>×</button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="profile-edit-form">
          <div className="form-section">
            <h3>Personal Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="first_name">First Name *</label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="Enter your first name"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="middle_name">Middle Name</label>
                <input
                  type="text"
                  id="middle_name"
                  name="middle_name"
                  value={formData.middle_name}
                  onChange={handleChange}
                  placeholder="Enter your middle name (optional)"
                />
              </div>
              <div className="form-group">
                <label htmlFor="last_name">Last Name *</label>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  placeholder="Enter your last name"
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Contact Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="email">Email Address *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your.email@example.com"
                  required
                  disabled
                />
                <small className="field-hint">Email cannot be changed after registration</small>
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+63 912 345 6789"
                />
                <small className="field-hint">Include country code for better contact</small>
              </div>
              <div className="form-group">
                <label htmlFor="website">Personal Website</label>
                <input
                  type="url"
                  id="website"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="https://yourwebsite.com"
                />
                <small className="field-hint">Share your portfolio or personal website</small>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Personal Details</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="birth_date">Date of Birth</label>
                <input
                  type="date"
                  id="birth_date"
                  name="birth_date"
                  value={formData.birth_date}
                  onChange={handleChange}
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 13)).toISOString().split('T')[0]}
                />
                <small className="field-hint">Must be at least 13 years old to use our services</small>
              </div>
              <div className="form-group">
                <label htmlFor="gender">Gender Identity</label>
                <select id="gender" name="gender" value={formData.gender} onChange={handleChange}>
                  <option value="">Choose your gender identity</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
                <small className="field-hint">This information helps us provide personalized services</small>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Location</h3>
            <div className="form-grid">
              <div className="form-group full-width">
                <label htmlFor="address">Street Address</label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter your complete street address (e.g., Block 1, Lot 5, Purok 2, Phase 3)"
                />
                <small className="field-hint">Include house number, street, purok, or subdivision details</small>
              </div>
              <div className="form-group">
                <label htmlFor="barangay">Barangay in Mati City *</label>
                <select
                  id="barangay"
                  name="barangay"
                  value={formData.barangay}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose your barangay</option>
                  {MATI_CITY_BARANGAYS.map(barangay => (
                    <option key={barangay} value={barangay}>
                      Barangay {barangay}
                    </option>
                  ))}
                </select>
                <small className="field-hint">Select the barangay where you currently reside</small>
              </div>
            </div>
            <div className="location-info">
              <p className="info-text">
                📍 <strong>City:</strong> Mati City<br/>
                📍 <strong>Province:</strong> Davao Oriental<br/>
                📍 <strong>Region:</strong> CARAGA (Region XIII)
              </p>
            </div>
          </div>

          {isServiceProvider && (
            <div className="form-section">
              <h3>Professional Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="specialization">Primary Specialization</label>
                  <input
                    type="text"
                    id="specialization"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    placeholder="e.g., Web Development, Graphic Design, Photography"
                  />
                  <small className="field-hint">What services do you specialize in?</small>
                </div>
                <div className="form-group">
                  <label htmlFor="experience_level">Experience Level</label>
                  <select id="experience_level" name="experience_level" value={formData.experience_level} onChange={handleChange}>
                    <option value="">Choose your experience level</option>
                    <option value="beginner">Beginner (0-2 years)</option>
                    <option value="intermediate">Intermediate (2-5 years)</option>
                    <option value="experienced">Experienced (5-10 years)</option>
                    <option value="expert">Expert (10+ years)</option>
                  </select>
                  <small className="field-hint">How long have you been providing this service?</small>
                </div>
                <div className="form-group">
                  <label htmlFor="hourly_rate">Hourly Rate (₱)</label>
                  <input
                    type="number"
                    id="hourly_rate"
                    name="hourly_rate"
                    value={formData.hourly_rate}
                    onChange={handleChange}
                    placeholder="500.00"
                    min="0"
                    step="0.01"
                  />
                  <small className="field-hint">Your standard rate per hour in Philippine Pesos</small>
                </div>
                <div className="form-group">
                  <label htmlFor="availability">Work Availability</label>
                  <select id="availability" name="availability" value={formData.availability} onChange={handleChange}>
                    <option value="">Choose your availability</option>
                    <option value="full_time">Full Time (40+ hours/week)</option>
                    <option value="part_time">Part Time (20-40 hours/week)</option>
                    <option value="weekends">Weekends Only</option>
                    <option value="flexible">Flexible Schedule</option>
                  </select>
                  <small className="field-hint">When are you typically available for work?</small>
                </div>
              </div>
            </div>
          )}

          <div className="form-section">
            <h3>{isServiceProvider ? 'About Your Services' : 'About Yourself'}</h3>
            <div className="form-group">
              <label htmlFor="bio">
                {isServiceProvider ? 'Service Description & Expertise' : 'Personal Bio'}
              </label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows="5"
                placeholder={isServiceProvider ?
                  "Describe your services, skills, experience, and what makes you unique. Share your achievements, certifications, or notable projects..." :
                  "Tell others about yourself, your interests, hobbies, and what services you're looking for. Share what makes you unique..."
                }
              />
              <small className="field-hint">
                {isServiceProvider ?
                  'This helps clients understand your expertise and decide to work with you' :
                  'This helps service providers understand your needs and preferences'
                }
              </small>
              <div className="character-count">
                <span className={formData.bio.length > 500 ? 'over-limit' : ''}>
                  {formData.bio.length}/1000 characters
                </span>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onCancel} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}