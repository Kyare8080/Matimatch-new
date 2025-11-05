import React, { useEffect, useState } from 'react';
import './LoginAnimation.css';
import matimatchLogo from '../assets/images/matimatch_logo_v2-removebg-preview.png';

const LoginAnimation = ({ userType, userName, onAnimationComplete }) => {
  const [showWelcome, setShowWelcome] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setShowWelcome(true);
    }, 800);

    const timer2 = setTimeout(() => {
      setFadeOut(true);
    }, 4500);

  
    const timer3 = setTimeout(() => {
      onAnimationComplete();
    }, 5500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [onAnimationComplete]);

  const getWelcomeMessage = () => {
    switch (userType) {
      case 'service_seeker':
        return "Welcome to MatiMatch Where meets who needs you";
      case 'service_provider':
        return "Welcome to MatiMatch Where meets who you need";
      case 'admin':
        return "Welcome Admin";
      default:
        return "Welcome to MatiMatch";
    }
  };

  return (
    <div className={`login-animation-overlay ${userType} ${fadeOut ? 'fade-out' : ''}`}>
      <div className="login-animation-container">
        <div className="logo-animation">
          <img src={matimatchLogo} alt="MatiMatch Logo" className="animated-logo" />
          {showWelcome && userName && userType !== 'admin' && (
            <p className="user-greeting-logo">Hello, {userName}!</p>
          )}
          {showWelcome && userType === 'admin' && (
            <p className="admin-greeting-logo">Welcome Admin</p>
          )}
        </div>

        {showWelcome && userType !== 'admin' && (
          <div className="welcome-message">
            <h1>{getWelcomeMessage()}</h1>
          </div>
        )}

        <div className="loading-section">
          <div className="loading-dots">
            <div className="dot dot-1"></div>
            <div className="dot dot-2"></div>
            <div className="dot dot-3"></div>
          </div>
          <p className="loading-message">Logging in...</p>
        </div>

      </div>
    </div>
  );
};

export default LoginAnimation;