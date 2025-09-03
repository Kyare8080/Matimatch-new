import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ServiceProviderSignupPage.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function ServiceProviderSignupPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    dateOfBirth: "",
    phoneNumber: "",
    location: "",
    preferredCategories: "",
    password: "",
    confirmPassword: ""
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (!formData.fullName || !formData.email || !formData.password || !formData.confirmPassword) {
      setError("Please fill in all required fields");
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      return false;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: formData.fullName,
          email: formData.email,
          date_of_birth: formData.dateOfBirth,
          phone_number: formData.phoneNumber,
          location: formData.location,
          preferred_categories: formData.preferredCategories.split(',').map(cat => cat.trim()),
          password: formData.password,
          user_type: 'service_provider'
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store user data and token
        sessionStorage.setItem('token', data.token);
        sessionStorage.setItem('user', JSON.stringify(data.user));
        
        // Show success message and redirect
        alert('Registration successful! Welcome to MatiMatch.');
        navigate('/provider-dashboard');
      } else {
        setError(data.message || 'Registration failed. Please try again.');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="provider-signup-page">
      <div className="provider-signup-container">
        <div className="provider-signup-form-section">
          <div className="provider-signup-form-container">
            {/* Back Button */}
            <Link to="/signup" className="provider-back-button">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15,18 9,12 15,6"></polyline>
              </svg>
              Back
            </Link>

            <h1>Service Provider Sign up</h1>
            {error && <div className="provider-error-message">{error}</div>}
          
            <form onSubmit={handleSubmit}>
              <div className="provider-form-columns">
                <div className="form-column">
                  <div className="provider-input-group">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      placeholder="Enter your full name"
                      disabled={isLoading}
                      required
                    />
                  </div>
                  
                  <div className="provider-input-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter your email"
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Service Categories</label>
                    <input
                      type="text"
                      name="preferredCategories"
                      value={formData.preferredCategories}
                      onChange={handleInputChange}
                      placeholder="e.g., Web Development, Design, Consulting"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Enter password (min 6 characters)"
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>

                <div className="form-column">
                  <div className="provider-input-group">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleInputChange}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleInputChange}
                      placeholder="Enter phone number"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Location</label>
                    <input
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder="Enter your location"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="provider-input-group">
                    <label>Confirm Password *</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Confirm password"
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>
              </div>

              <button type="submit" className="provider-signup-button" disabled={isLoading}>
                {isLoading ? 'Creating Account...' : 'Sign Up'}
              </button>
            </form>

            <div className="provider-login-link">
              Already have an account? <Link to="/login">Login</Link>
            </div>
          </div>
        </div>

        <div className="provider-logo-section">
          <div className="provider-logo-container">
            <img src={matimatchLogo} alt="MatiMatch Logo" className="provider-logo" />
          </div>
        </div>
      </div>
    </div>
  );
} 