import React from "react";
import { Link } from "react-router-dom";
import "./ServiceProviderDashboard.css";
import matimatchLogo from "./assets/images/matimatch_logo_v2-removebg-preview.png";

const navItems = [
  { key: "dashboard", label: "Dashboard", icon: "📊" },
  { key: "my-listing", label: "My Listings", icon: "📋" },
  { key: "appointments", label: "Appointments", icon: "📅" },
  { key: "analytics", label: "Analytics", icon: "📈" },
  { key: "reviews", label: "Reviews", icon: "⭐" },
  { key: "messages", label: "Messages", icon: "💬" },
  { key: "profile", label: "My Profile", icon: "👤" },
  { key: "notifications", label: "Notifications", icon: "🔔" }
];

const sampleListings = new Array(6).fill(null).map((_, i) => ({
  id: i + 1,
  title: `Listing ${i + 1}`,
  desc: "Brief overview of the service offering. Click to manage bookings.",
  price: `$${50 + i * 15}`
}));

export default function ServiceProviderDashboard() {
  return (
    <div className="sp-dashboard">
      <aside className="sp-sidebar">
        <div className="sp-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="sp-logo" />
        </div>

        <nav className="sp-nav">
          {navItems.map((item) => (
            <Link key={item.key} to="#" className="sp-nav-item">
              <span className="sp-nav-icon">{item.icon}</span>
              <span className="sp-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sp-logout">
          <button className="sp-logout-btn">Logout</button>
        </div>
      </aside>

      <main className="sp-main">
        <header className="sp-header">
          <div className="sp-username">Provider Name</div>
          <div className="sp-header-actions">
            <button className="sp-icon-btn" title="Notifications">🔔</button>
            <button className="sp-icon-btn" title="Account">👤</button>
          </div>
        </header>

        <section className="sp-content">
          <h1 className="sp-page-title">Dashboard</h1>

          <div className="sp-hero">
            <div className="sp-hero-left">
              <h2>Your active listings & upcoming bookings</h2>
              <p>Manage services, view appointments and track performance.</p>
              <div className="sp-hero-actions">
                <button className="btn-primary">Add New Listing</button>
                <button className="btn-outline">View Appointments</button>
              </div>
            </div>
            <div className="sp-hero-stats" aria-hidden>
              <div className="stat">
                <div className="stat-value">24</div>
                <div className="stat-label">Bookings</div>
              </div>
              <div className="stat">
                <div className="stat-value">4.8</div>
                <div className="stat-label">Rating</div>
              </div>
            </div>
          </div>

          <h2 className="sp-section-title">Your Listings</h2>

          <div className="sp-grid">
            {sampleListings.map((c) => (
              <article key={c.id} className="sp-card">
                <div className="sp-card-media" />
                <div className="sp-card-body">
                  <div className="sp-card-row">
                    <h3>{c.title}</h3>
                    <div className="price">{c.price}</div>
                  </div>
                  <p>{c.desc}</p>
                  <div className="sp-card-actions">
                    <button className="btn-sm">View</button>
                    <button className="btn-sm-outline">Edit</button>
                    <button className="btn-sm-outline">Bookings</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}