import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "./LoginPage.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";
import LoginAnimation from "./LoginAnimation";

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [userData, setUserData] = useState(null);
  const [banModal, setBanModal] = useState({ show: false, message: "" });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Handle registration success messages and pre-populate email
    if (location.state) {
      if (location.state.message) {
        setSuccess(location.state.message);
        // Clear the success message after 5 seconds
        setTimeout(() => {
          setSuccess("");
        }, 5000);
      }
      if (location.state.email) {
        setEmail(location.state.email);
      }
    }
  }, [location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          remember_me: rememberMe
        }),
      });

      const data = await response.json().catch(err => {
        console.error('Error parsing JSON response:', err);
        return { success: false, message: 'Invalid server response' };
      });

      console.log('Login response data:', data);

      if (response.ok && data.success) {
        // Store JWT token and user data with account_type
        const userDataToStore = {
          ...data.user,
          account_type: data.account_type // Add account_type to stored user data
        };

        if (rememberMe) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(userDataToStore));
        } else {
          sessionStorage.setItem('token', data.token);
          sessionStorage.setItem('user', JSON.stringify(userDataToStore));
        }

        // Store user data with account_type and show animation
        setUserData(userDataToStore);
        setShowAnimation(true);
      } else {
        const errorMessage = data.message || 'Login failed. Please try again.';

        // Check if it's a ban message or 403 status - show as popup modal
        if (response.status === 403 || data.banned || errorMessage.includes('You are currently banned')) {
          console.log('🚫 Banned user detected, showing ban modal');
          setBanModal({ show: true, message: errorMessage });
        } else {
          setError(errorMessage);
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      console.error('Error handling response:', error);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnimationComplete = () => {
    // Redirect based on account type after animation
    if (userData?.account_type === 'admin') {
      // Admin users go to admin dashboard
      navigate('/admin');
    } else if (userData?.user_type === 'service_provider') {
      // Regular users with provider type
      navigate('/provider-dashboard');
    } else if (userData?.user_type === 'service_seeker') {
      // Regular users with seeker type
      navigate('/seeker-dashboard');
    } else {
      // Fallback for unknown user types
      console.log('Unknown user type, redirecting to seeker dashboard. UserData:', userData);
      navigate('/seeker-dashboard');
    }
  };

  const handleCloseBanModal = () => {
    setBanModal({ show: false, message: "" });
  };

  if (showAnimation && userData) {
    const userType = userData?.account_type === 'admin' ? 'admin' : userData?.user_type || 'service_seeker';
    const userName = userData?.profile?.first_name || userData?.first_name || userData?.full_name || userData?.email;

    return (
      <LoginAnimation
        userType={userType}
        userName={userName}
        onAnimationComplete={handleAnimationComplete}
      />
    );
  }

  return (
    <div className="login-page">
      {/* Left Column - Logo Section */}
      <div className="logo-section">
        <div className="logo-container">
          <img src={matimatchLogo} alt="MatiMatch Logo" className="logo" />
        </div>
      </div>

      {/* Right Column - Login Form */}
      <div className="form-section">
        <div className="login-form-container">
          {/* Back to Landing Page Button */}
          <Link to="/" className="back-to-home-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9,22 9,12 15,12 15,22"/>
            </svg>
            Home
          </Link>
          
          <h1 className="login-title">Login</h1>
          <p className="welcome-message">Welcome to MatiMatch. Login to your account.</p>

          {success && <p className="success-message">{success}</p>}
          {error && <p className="error-message">{error}</p>}

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="email" className="input-label">Email</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-input"
                disabled={isLoading}
              />
            </div>

            <div className="input-group">
              <label htmlFor="password" className="input-label">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-input"
                disabled={isLoading}
              />
            </div>

            <div className="form-options">
              <div className="remember-me">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="checkbox"
                  disabled={isLoading}
                />
                <label htmlFor="rememberMe" className="checkbox-label">Remember me</label>
              </div>
              <Link to="/forgot-password" className="forgot-password">Forgot Password?</Link>
            </div>

            <button 
              type="submit" 
              className="login-button"
              disabled={isLoading}
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="signup-link">
            <p>Don't have an account? <Link to="/signup" className="signup-text">Sign up</Link></p>
          </div>
        </div>
      </div>

      {/* Ban Modal */}
      {banModal.show && (
        <div className="ban-modal-overlay">
          <div className="ban-modal">
            <div className="ban-modal-header">
              <h3>🚫 Account Temporarily Banned</h3>
              <button className="ban-modal-close" onClick={handleCloseBanModal}>×</button>
            </div>
            <div className="ban-modal-body">
              <p>{banModal.message}</p>
            </div>
            <div className="ban-modal-footer">
              <button className="ban-modal-btn" onClick={handleCloseBanModal}>
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}