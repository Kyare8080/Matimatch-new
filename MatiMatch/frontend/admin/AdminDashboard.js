import { useState } from "react";
import { Link } from "react-router-dom";
import "./AdminDashboard.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

export default function AdminDashboard() {
  const [activePage, setActivePage] = useState("overview");

  const navigationItems = [
    { id: "overview", label: "Overview", icon: "📊", active: true },
    { id: "users", label: "Users", icon: "👥" },
    { id: "verification", label: "Verification Queue", icon: "📋" },
    { id: "services", label: "Services", icon: "🏢" },
    { id: "categories", label: "Categories", icon: "📁" },
    { id: "analytics", label: "Analytics / Forecasts", icon: "📈" },
    { id: "feedback", label: "Feedback & Reports", icon: "💬" },
    { id: "reviews", label: "Flagged Reviews", icon: "⭐" }
  ];

  const handleNavigation = (pageId) => {
    setActivePage(pageId);
  };

  return (
    <div className="admin-dashboard">
      {/* Left Sidebar */}
      <div className="sidebar">
        {/* Logo Section */}
        <div className="logo-section">
          <img src={matimatchLogo} alt="MatiMatch Logo" className="logo" />
        </div>

        {/* Navigation Menu */}
        <nav className="navigation">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`nav-button ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNavigation(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Logout Button */}
        <div className="logout-section">
          <button className="logout-button">
            <span className="nav-icon">➡️</span>
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        {/* Top Header Bar */}
        <header className="header">
          <div className="user-section">
            <span className="user-icon">👤</span>
            <span className="username">Admin User</span>
          </div>
          <div className="header-icons">
            <button className="notification-button">
              <span className="notification-icon">🔔</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="content">
          <h1 className="page-title">Overview</h1>
          
          {/* Content Grid */}
          <div className="content-grid">
            {/* Large top block */}
            <div className="content-block large">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>

            {/* Two medium blocks */}
            <div className="content-block medium">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>
            <div className="content-block medium">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>

            {/* Two more medium blocks */}
            <div className="content-block medium">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>
            <div className="content-block medium">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>

            {/* Bottom blocks - one wider, one narrower */}
            <div className="content-block wide">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>
            <div className="content-block narrow">
              <div className="block-placeholder">
                <span className="placeholder-text">Text & Image</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
