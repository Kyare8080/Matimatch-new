import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ServiceProviderDashboard.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const navItems = [
  { key: "dashboard", label: "Dashboard", icon: "📊", path: "/provider-dashboard" },
  { key: "my-listing", label: "My Listings", icon: "📋", path: "/my-listings" },
  { key: "appointments", label: "Appointments", icon: "📅", path: "/appointments" },
  { key: "analytics", label: "Analytics", icon: "📈", path: "/analytics" },
  { key: "reviews", label: "Reviews", icon: "⭐", path: "/reviews" },
  { key: "messages", label: "Messages", icon: "💬", path: "/messages" },
  { key: "profile", label: "My Profile", icon: "👤", path: "/profile" },
  { key: "notifications", label: "Notifications", icon: "🔔", path: "/notifications" }
];

export default function ServiceProviderDashboard() {
  const [user, setUser] = useState(null);
  const [listings, setListings] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    rating: 0,
    revenue: 0,
    activeListings: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Get authentication token
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // API call with authentication
  const authenticatedFetch = async (url, options = {}) => {
    const token = getToken();
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });
  };

  useEffect(() => {
    const initializeDashboard = async () => {
      const token = getToken();
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Get user data
        const userResponse = await authenticatedFetch(`${API_BASE_URL}/user/profile`);
        if (userResponse.ok) {
          const userData = await userResponse.json();
          setUser(userData);
        }

        // Get provider listings
        const listingsResponse = await authenticatedFetch(`${API_BASE_URL}/provider/listings`);
        if (listingsResponse.ok) {
          const listingsData = await listingsResponse.json();
          setListings(listingsData.listings || []);
        }

        // Get provider statistics
        const statsResponse = await authenticatedFetch(`${API_BASE_URL}/provider/stats`);
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setStats({
            totalBookings: statsData.total_bookings || 0,
            rating: statsData.average_rating || 0,
            revenue: statsData.total_revenue || 0,
            activeListings: statsData.active_listings || 0
          });
        }

      } catch (error) {
        console.error('Dashboard initialization error:', error);
        setError('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    initializeDashboard();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await authenticatedFetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST'
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage and redirect
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const handleEditListing = (listingId) => {
    navigate(`/edit-listing/${listingId}`);
  };

  const handleViewBookings = (listingId) => {
    navigate(`/listing-bookings/${listingId}`);
  };

  if (isLoading) {
    return (
      <div className="sp-dashboard">
        <div className="loading-container">
          <div className="loading-spinner">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-dashboard">
      <aside className="sp-sidebar">
        <div className="sp-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="sp-logo" />
        </div>

        <nav className="sp-nav">
          {navItems.map((item) => (
            <Link key={item.key} to={item.path} className="sp-nav-item">
              <span className="sp-nav-icon">{item.icon}</span>
              <span className="sp-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sp-logout">
          <button className="sp-logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <main className="sp-main">
        <header className="sp-header">
          <div className="sp-username">
            {user ? user.full_name : 'Provider Name'}
          </div>
          <div className="sp-header-actions">
            <Link to="/notifications" className="sp-icon-btn" title="Notifications">🔔</Link>
            <Link to="/profile" className="sp-icon-btn" title="Account">👤</Link>
          </div>
        </header>

        <section className="sp-content">
          <h1 className="sp-page-title">Dashboard</h1>

          {error && <div className="error-message">{error}</div>}

          <div className="sp-hero">
            <div className="sp-hero-left">
              <h2>Your active listings & upcoming bookings</h2>
              <p>Manage services, view appointments and track performance.</p>
              <div className="sp-hero-actions">
                <Link to="/add-listing" className="btn-primary">Add New Listing</Link>
                <Link to="/appointments" className="btn-outline">View Appointments</Link>
              </div>
            </div>
            <div className="sp-hero-stats" aria-hidden>
              <div className="stat">
                <div className="stat-value">{stats.totalBookings}</div>
                <div className="stat-label">Bookings</div>
              </div>
              <div className="stat">
                <div className="stat-value">{stats.rating.toFixed(1)}</div>
                <div className="stat-label">Rating</div>
              </div>
              <div className="stat">
                <div className="stat-value">{stats.activeListings}</div>
                <div className="stat-label">Active</div>
              </div>
            </div>
          </div>

          <h2 className="sp-section-title">Your Listings</h2>

          <div className="sp-grid">
            {listings.length > 0 ? (
              listings.map((listing) => (
                <article key={listing.id} className="sp-card">
                  <div className="sp-card-media" />
                  <div className="sp-card-body">
                    <div className="sp-card-row">
                      <h3>{listing.title}</h3>
                      <div className="price">${listing.price}</div>
                    </div>
                    <p>{listing.description}</p>
                    <p className="listing-status">Status: {listing.status}</p>
                    <div className="sp-card-actions">
                      <Link to={`/listing/${listing.id}`} className="btn-sm">View</Link>
                      <button 
                        className="btn-sm-outline"
                        onClick={() => handleEditListing(listing.id)}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn-sm-outline"
                        onClick={() => handleViewBookings(listing.id)}
                      >
                        Bookings
                      </button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              // Default message when no listings
              <div className="no-listings">
                <p>You haven't created any listings yet.</p>
                <Link to="/add-listing" className="btn-primary">Create Your First Listing</Link>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}