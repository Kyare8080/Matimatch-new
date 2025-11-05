import React from 'react';

const FavoritesPage = ({ dashboardData }) => {
  const handleServiceAction = (serviceId, action) => {
    console.log(`Service ${action} for ${serviceId}`);
  };

  return (
    <div className="favorites-content">
      <h1 className="ss-page-title">Favorite Services</h1>

      <div className="ss-grid">
        {dashboardData.favorites.map((service) => (
          <article key={service.id} className="ss-card">
            <div className="ss-card-media" />
            <div className="ss-card-body">
              <h3>{service.title}</h3>
              <p className="service-provider">By: {service.provider}</p>
              <div className="service-rating">
                <span className="rating">⭐ {service.rating}</span>
                <span className="service-price">${service.price}</span>
              </div>
              <div className="ss-card-actions">
                <button className="btn-sm" onClick={() => handleServiceAction(service.id, 'view')}>
                  View Details
                </button>
                <button className="btn-sm-outline" onClick={() => handleServiceAction(service.id, 'remove')}>
                  Remove ♡
                </button>
                <button className="btn-sm-outline" onClick={() => handleServiceAction(service.id, 'contact')}>
                  Contact
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export default FavoritesPage;