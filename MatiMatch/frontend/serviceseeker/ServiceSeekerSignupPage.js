import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ServiceSeekerSignupPage.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function ServiceSeekerSignupPage() {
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
          user_type: 'service_seeker'
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store user data and token
        sessionStorage.setItem('token', data.token);
        sessionStorage.setItem('user', JSON.stringify(data.user));
        
        // Show success message and redirect
        alert('Registration successful! Welcome to MatiMatch.');
        navigate('/seeker-dashboard');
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
    <div className="seeker-signup-page">
      <div className="seeker-signup-container">
        <div className="seeker-signup-form-section">
          <div className="seeker-signup-form-container">
            {/* Back Button */}
            <Link to="/signup" className="seeker-back-button">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15,18 9,12 15,6"></polyline>
              </svg>
              Back
            </Link>

            <h1>Service Seeker Sign up</h1>
            {error && <div className="seeker-error-message">{error}</div>}
          
            <form onSubmit={handleSubmit}>
              <div className="seeker-form-columns">
                <div className="form-column">
                  <div className="seeker-input-group">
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
                  
                  <div className="seeker-input-group">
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

                  <div className="seeker-input-group">
                    <label>Preferred Categories/Services</label>
                    <input
                      type="text"
                      name="preferredCategories"
                      value={formData.preferredCategories}
                      onChange={handleInputChange}
                      placeholder="e.g., Plumbing, Electrical, Home Repair"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="seeker-input-group">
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
                  <div className="seeker-input-group">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleInputChange}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="seeker-input-group">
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

                  <div className="seeker-input-group">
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

                  <div className="seeker-input-group">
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

              <button type="submit" className="seeker-signup-button" disabled={isLoading}>
                {isLoading ? 'Creating Account...' : 'Sign Up'}
              </button>
            </form>

            <div className="seeker-login-link">
              Already have an account? <Link to="/login">Login</Link>
            </div>
          </div>
        </div>

        <div className="seeker-logo-section">
          <div className="seeker-logo-container">
            <img src={matimatchLogo} alt="MatiMatch Logo" className="seeker-logo" />
          </div>
        </div>
      </div>
    </div>
  );
}