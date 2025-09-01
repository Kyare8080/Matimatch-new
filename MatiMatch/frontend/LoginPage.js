import { useState } from "react";
import { Link } from "react-router-dom";
import "./LoginPage.css";
import matimatchLogo from "./assets/images/matimatch_logo_v2-removebg-preview.png";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }
    setError("");
    console.log("Login attempt:", { email, password, rememberMe });
  };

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
          <h1 className="login-title">Login</h1>
          <p className="welcome-message">Welcome to MatiLink login to your account.</p>

          {error && <p className="error-message">{error}</p>}

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="email" className="input-label">Email/Username</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email or username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-input"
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
                />
                <label htmlFor="rememberMe" className="checkbox-label">Remember me</label>
              </div>
              <a href="#" className="forgot-password">Forgot Password?</a>
            </div>

            <button type="submit" className="login-button">
              Login
            </button>
          </form>

         <div className="signup-link">
      <p>Don't have an account? <Link to="/signup" className="signup-text">Sign up</Link></p>
      </div>
        </div>
      </div>
    </div>
  );
}
