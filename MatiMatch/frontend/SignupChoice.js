import { useNavigate } from "react-router-dom";
import "./SignupChoice.css";

function SignupChoice() {
  const navigate = useNavigate();

  const handleSeekerSignup = () => {
    navigate("/seeker-signup");
  };

  const handleProviderSignup = () => {
    navigate("/provider-signup");
  };

  const handleLoginClick = () => {
    navigate("/login");
  };

  return (
    <div className="signup-choice-page">
      <div className="choice-section">
        <div className="choice-container">
          <h1 className="choice-title">Choose Account Type</h1>
          <p className="choice-message">Select how you want to join MatiMatch</p>

          <div className="choice-buttons">
            <button 
              className="choice-button seeker"
              onClick={handleSeekerSignup}
            >
              <div className="choice-icon">👤</div>
              <h2>Service Seeker</h2>
              <p>Find and book services from skilled professionals</p>
            </button>

            <button 
              className="choice-button provider"
              onClick={handleProviderSignup}
            >
              <div className="choice-icon">🛠️</div>
              <h2>Service Provider</h2>
              <p>Offer your services and grow your business</p>
            </button>
          </div>

          <div className="login-link">
            <p>Already have an account? 
              <span onClick={handleLoginClick} className="login-text">Login</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignupChoice;