import React from "react";
import { Link } from "react-router-dom";
import "./ServiceSeekerDashboard.css";
import matimatchLogo from "./assets/images/matimatch_logo_v2-removebg-preview.png";

const navItems = [
  { key: "dashboard", label: "Dashboard", icon: "📊" },
  { key: "browse", label: "Browse Services", icon: "🔎" },
  { key: "bookings", label: "My Bookings", icon: "🧾" },
  { key: "post", label: "Post a Request", icon: "➕" },
  { key: "reviews", label: "Reviews", icon: "⭐" },
  { key: "messages", label: "Messages", icon: "💬" },
  { key: "profile", label: "Profile", icon: "👤" },
  { key: "notifications", label: "Notifications", icon: "🔔" }
];

const sampleCards = new Array(6).fill(null).map((_, i) => ({
  id: i + 1,
  title: `Service ${i + 1}`,
  desc: "Short description of the service. Click to view details.",
}));

export default function ServiceSeekerDashboard() {
  return (
    <div className="ss-dashboard">
      <aside className="ss-sidebar">
        <div className="ss-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="ss-logo" />
        </div>

        <nav className="ss-nav">
          {navItems.map((item) => (
            <Link key={item.key} to="#" className="ss-nav-item">
              <span className="ss-nav-icon">{item.icon}</span>
              <span className="ss-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="ss-logout">
          <button className="ss-logout-btn">Logout</button>
        </div>
      </aside>

      <main className="ss-main">
        <header className="ss-header">
          <div className="ss-username">Username</div>
          <div className="ss-header-actions">
            <button className="ss-icon-btn" title="Notifications">🔔</button>
            <button className="ss-icon-btn" title="Account">👤</button>
          </div>
        </header>

        <section className="ss-content">
          <h1 className="ss-page-title">Dashboard</h1>

          <div className="ss-hero">
            <div className="ss-hero-left">
              <h2>Find the right service providers</h2>
              <p>Search, compare and book professionals near you.</p>
              <div className="ss-hero-actions">
                <button className="btn-primary">Browse Services</button>
                <button className="btn-outline">Post Request</button>
              </div>
            </div>
            <div className="ss-hero-image" aria-hidden />
          </div>

          <h2 className="ss-section-title">Recommended for you</h2>

          <div className="ss-grid">
            {sampleCards.map((c) => (
              <article key={c.id} className="ss-card">
                <div className="ss-card-media" />
                <div className="ss-card-body">
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                  <div className="ss-card-actions">
                    <button className="btn-sm">View</button>
                    <button className="btn-sm-outline">Contact</button>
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