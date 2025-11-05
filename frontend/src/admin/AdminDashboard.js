import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

// Components
import LogoutConfirmation from "../components/LogoutConfirmation";

// Services (OOP Architecture)
import DashboardDataService from "../components/DashboardDataService";
import AdminService from "./AdminService";

// Page Components
import AdminOverview from "./AdminOverview";
import CategoriesManagement from "./CategoriesManagement";
import UsersManagement from "./UsersManagement";
import VerificationManagement from "./VerificationManagement";
import AdminAnalyticsPage from "./AdminAnalyticsPage";
import ReportsPage from "./ReportsPage";
import NotificationsPage from "./NotificationsPage";

/**
 * Admin Dashboard - Main Component
 * Refactored using OOP principles with service classes
 */
export default function AdminDashboard() {
  // Initialize services
  const [dashboardService] = useState(() => new DashboardDataService());
  const [adminService] = useState(() => new AdminService());

  // Navigation and UI state
  const [activePage, setActivePage] = useState("overview");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // User and data state
  const [user, setUser] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    stats: {},
    users: [],
    categories: [],
    verificationRequests: [],
    recentActivities: [],
    analytics: {}
  });

  // Component modal state
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const navigate = useNavigate();

  const navigationItems = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "users", label: "Users", icon: "👥" },
    { id: "categories", label: "Categories", icon: "📂" },
    { id: "verification", label: "Verification", icon: "✅" },
    { id: "analytics", label: "Analytics", icon: "📈" },
    { id: "reports", label: "Reports", icon: "📄" },
    { id: "notifications", label: "Notifications", icon: "🔔" }
  ];

  // Initialize dashboard data
  useEffect(() => {
    const initializeDashboard = async () => {
      setIsLoading(true);
      try {
        // Use admin profile endpoint instead of regular user endpoint
        const token = dashboardService.getToken();
        if (!token) {
          throw new Error('No authentication token found');
        }

        const response = await dashboardService.makeRequest('/admin/profile');
        if (!response.ok) {
          throw new Error('Failed to load admin profile');
        }

        const profileData = await response.json();
        const userData = profileData.admin || profileData.user;
        setUser(userData);

        // Use mock data for now (replace with real API calls later)
        const mockData = adminService.createMockAdminData();
        setDashboardData(mockData);

      } catch (error) {
        adminService.handleError(error, setError);
        if (error.message === 'No authentication token found' || error.message === 'Failed to load admin profile') {
          // Redirect to admin login page (you'll need to create this)
          navigate('/login'); // Change this to '/admin/login' when admin login page exists
        }
      } finally {
        setIsLoading(false);
      }
    };

    initializeDashboard();
  }, [navigate, dashboardService, adminService]);

  // Event handlers
  const handleNavigation = (pageId) => {
    setActivePage(pageId);
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      // Admin logout should use admin endpoint
      const response = await dashboardService.makeRequest('/admin/logout', { method: 'POST' });
      dashboardService.clearAuth();
      navigate('/login'); // Change this to '/admin/login' when admin login page exists
    } catch (error) {
      console.error('Logout error:', error);
      navigate('/login'); // Navigate anyway
    }
  };

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  // Content rendering
  const renderContent = () => {
    const commonProps = {
      user,
      dashboardData,
      dashboardService,
      adminService,
      setActivePage: handleNavigation,
      onError: setError
    };

    switch (activePage) {
      case "overview":
        return <AdminOverview {...commonProps} />;

      case "users":
        return <UsersManagement {...commonProps} />;

      case "categories":
        return <CategoriesManagement {...commonProps} />;

      case "verification":
        return <VerificationManagement {...commonProps} />;

      case "analytics":
        return <AdminAnalyticsPage {...commonProps} />;

      case "reports":
        return <ReportsPage {...commonProps} />;

      case "notifications":
        return <NotificationsPage {...commonProps} />;

      default:
        return <div className="admin-content">Page not found</div>;
    }
  };

  if (isLoading) {
    return (
      <div className="admin-dashboard">
        <div className="loading-container">
          <div className="loading-spinner">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <aside className={`admin-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="admin-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="admin-logo" />
        </div>
        
        <button 
          className="admin-collapse-btn" 
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isSidebarCollapsed ? '»' : '«'}
        </button>

        <nav className="admin-nav">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`admin-nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNavigation(item.id)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              <span className="admin-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-logout">
          <button className="admin-logout-btn" onClick={handleLogout}>
            <span className="admin-nav-icon">🚪</span>
            <span className="admin-nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div className="admin-username">
            Admin Panel - {user?.full_name || 'Administrator'}
          </div>
          <div className="admin-header-actions">
            <button className="admin-icon-btn" onClick={() => handleNavigation("notifications")}>
              🔔
            </button>
          </div>
        </header>

        <section className="admin-content">
          {error && <div className="error-message">{error}</div>}
          {renderContent()}
        </section>
      </main>

      {/* Logout Confirmation Modal */}
      <LogoutConfirmation
        isOpen={showLogoutConfirm}
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        userType="admin"
      />
    </div>
  );
}