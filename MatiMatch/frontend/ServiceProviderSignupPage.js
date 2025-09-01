import { useState } from "react";
import { Link } from "react-router-dom";
import "./ServiceProviderSignupPage.css";
import matimatchLogo from "./assets/images/matimatch_logo_v2-removebg-preview.png";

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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.fullName || !formData.email || !formData.password || !formData.confirmPassword) {
      setError("Please fill in all required fields");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setError("");
    console.log("Sign up attempt:", formData);
  };

  return (
    <div className="signup-page">
      {/* Left Column - Logo Section */}
      <div className="logo-section">
        <div className="logo-container">
          <img src={matimatchLogo} alt="MatiMatch Logo" className="logo" />
        </div>
      </div>

      {/* Right Column - Sign Up Form */}
      <div className="form-section">
        <div className="signup-form-container">
          {/* Back Button */}
          <Link to="/signup-choices" className="back-button">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15,18 9,12 15,6"></polyline>
            </svg>
            Back
          </Link>

          <h1 className="signup-title">Service Provider Sign up</h1>

          {error && <p className="error-message">{error}</p>}

          <form className="signup-form" onSubmit={handleSubmit}>
            <div className="form-grid">
              {/* Left Column Fields */}
              <div className="form-column">
                <div className="input-group">
                  <label htmlFor="fullName" className="input-label">Full Name</label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="email" className="input-label">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="preferredCategories" className="input-label">Preferred Categories/Services</label>
                  <input
                    id="preferredCategories"
                    name="preferredCategories"
                    type="text"
                    placeholder="e.g., Web Development, Design"
                    value={formData.preferredCategories}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="password" className="input-label">Password</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>
              </div>

              {/* Right Column Fields */}
              <div className="form-column">
                <div className="input-group">
                  <label htmlFor="dateOfBirth" className="input-label">Date of Birth</label>
                  <input
                    id="dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="phoneNumber" className="input-label">Phone Number</label>
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    placeholder="Enter your phone number"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="location" className="input-label">Location</label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    placeholder="Enter your location"
                    value={formData.location}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="confirmPassword" className="input-label">Confirm Password</label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className="signup-input"
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="signup-button">
              Sign up
            </button>
          </form>

          <div className="login-link">
            <p>Already have an account? <Link to="/login" className="login-text">Login</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}