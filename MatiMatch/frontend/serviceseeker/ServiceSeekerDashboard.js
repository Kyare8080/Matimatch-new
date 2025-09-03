import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ServiceSeekerDashboard.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const navItems = [
  { key: "dashboard", label: "Dashboard", icon: "📊", path: "/seeker-dashboard" },
  { key: "browse", label: "Browse Services", icon: "🔎", path: "/browse-services" },
  { key: "bookings", label: "My Bookings", icon: "🧾", path: "/my-bookings" },
  { key: "post", label: "Post a Request", icon: "➕", path: "/post-request" },
  { key: "reviews", label: "Reviews", icon: "⭐", path: "/my-reviews" },
  { key: "messages", label: "Messages", icon: "💬", path: "/messages" },
  { key: "profile", label: "Profile", icon: "👤", path: "/profile" },
  { key: "notifications", label: "Notifications", icon: "🔔", path: "/notifications" }
];

export default function ServiceSeekerDashboard() {
  const [user, setUser] = useState(null);
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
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

        // Get recommended services
        const servicesResponse = await authenticatedFetch(`${API_BASE_URL}/services/recommended`);
        if (servicesResponse.ok) {
          const servicesData = await servicesResponse.json();
          setServices(servicesData.services || []);
        }

        // Get recent bookings
        const bookingsResponse = await authenticatedFetch(`${API_BASE_URL}/bookings/recent`);
        if (bookingsResponse.ok) {
          const bookingsData = await bookingsResponse.json();
          setBookings(bookingsData.bookings || []);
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

  const handleContactProvider = async (serviceId) => {
    try {
      const response = await authenticatedFetch(`${API_BASE_URL}/messages/start`, {
        method: 'POST',
        body: JSON.stringify({ service_id: serviceId })
      });

      if (response.ok) {
        navigate('/messages');
      } else {
        alert('Failed to start conversation');
      }
    } catch (error) {
      console.error('Contact error:', error);
      alert('Network error occurred');
    }
  };

  if (isLoading) {
    return (
      <div className="ss-dashboard">
        <div className="loading-container">
          <div className="loading-spinner">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="ss-dashboard">
      <aside className="ss-sidebar">
        <div className="ss-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="ss-logo" />
        </div>

        <nav className="ss-nav">
          {navItems.map((item) => (
            <Link key={item.key} to={item.path} className="ss-nav-item">
              <span className="ss-nav-icon">{item.icon}</span>
              <span className="ss-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="ss-logout">
          <button className="ss-logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <main className="ss-main">
        <header className="ss-header">
          <div className="ss-username">
            {user ? `Welcome, ${user.full_name}` : 'Welcome'}
          </div>
          <div className="ss-header-actions">
            <Link to="/notifications" className="ss-icon-btn" title="Notifications">🔔</Link>
            <Link to="/profile" className="ss-icon-btn" title="Account">👤</Link>
          </div>
        </header>

        <section className="ss-content">
          <h1 className="ss-page-title">Dashboard</h1>

          {error && <div className="error-message">{error}</div>}

          <div className="ss-hero">
            <div className="ss-hero-left">
              <h2>Find the right service providers</h2>
              <p>Search, compare and book professionals near you.</p>
              <div className="ss-hero-actions">
                <Link to="/browse-services" className="btn-primary">Browse Services</Link>
                <Link to="/post-request" className="btn-outline">Post Request</Link>
              </div>
            </div>
            <div className="ss-hero-image" aria-hidden />
          </div>

          <h2 className="ss-section-title">
            {services.length > 0 ? 'Recommended for you' : 'Available Services'}
          </h2>

          <div className="ss-grid">
            {services.length > 0 ? (
              services.map((service) => (
                <article key={service.id} className="ss-card">
                  <div className="ss-card-media" />
                  <div className="ss-card-body">
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <p className="service-provider">By: {service.provider_name}</p>
                    <p className="service-price">${service.price}</p>
                    <div className="ss-card-actions">
                      <Link to={`/service/${service.id}`} className="btn-sm">View</Link>
                      <button 
                        className="btn-sm-outline"
                        onClick={() => handleContactProvider(service.id)}
                      >
                        Contact
                      </button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              // Default cards when no services are loaded
              Array.from({ length: 6 }, (_, i) => (
                <article key={i} className="ss-card">
                  <div className="ss-card-media" />
                  <div className="ss-card-body">
                    <h3>Service {i + 1}</h3>
                    <p>Discover amazing services from professionals in your area.</p>
                    <div className="ss-card-actions">
                      <Link to="/browse-services" className="btn-sm">Browse</Link>
                      <button className="btn-sm-outline">Learn More</button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          {bookings.length > 0 && (
            <>
              <h2 className="ss-section-title">Recent Bookings</h2>
              <div className="ss-grid">
                {bookings.slice(0, 3).map((booking) => (
                  <article key={booking.id} className="ss-card">
                    <div className="ss-card-media" />
                    <div className="ss-card-body">
                      <h3>{booking.service_title}</h3>
                      <p>Status: {booking.status}</p>
                      <p>Date: {new Date(booking.booking_date).toLocaleDateString()}</p>
                      <div className="ss-card-actions">
                        <Link to={`/booking/${booking.id}`} className="btn-sm">View Details</Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}