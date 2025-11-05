import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './LandingPage.css';
import matimatchLogo from '../assets/images/matimatch_logo_v2-removebg-preview.png';

const LandingPage = () => {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const navigate = useNavigate();

  const handleLoginClick = (e) => {
    e.preventDefault();
    setIsTransitioning(true);
    
    // Add smooth transition effect
    setTimeout(() => {
      navigate('/login');
    }, 500); // 500ms delay for smooth animation
  };
  const stats = [
    { number: '500+', label: 'Service Providers' },
    { number: '50+', label: 'Service Categories' },
    { number: '1000+', label: 'Happy Customers' },
    { number: '24/7', label: 'Support Available' }
  ];

  const services = [
    {
      icon: '🏠',
      title: 'Home Services',
      description: 'From plumbing to electrical repairs, find trusted professionals for all your home needs.',
      subcategories: ['Plumbing', 'Electrical Repairs', 'House Cleaning', 'Gardening']
    },
    {
      icon: '📚',
      title: 'Education & Tutoring',
      description: 'Connect with qualified tutors and educators for academic excellence.',
      subcategories: ['Academic Tutoring', 'Arts & Music', 'Special Skills', 'Exam Prep']
    },
    {
      icon: '💄',
      title: 'Beauty & Personal Care',
      description: 'Pamper yourself with professional beauty and wellness services.',
      subcategories: ['Haircut & Styling', 'Manicure & Pedicure', 'Massage Therapy', 'Makeup']
    },
    {
      icon: '🔨',
      title: 'Skilled Labor',
      description: 'Expert craftsmen for construction, repair, and specialized work.',
      subcategories: ['Carpentry', 'Welding', 'Masonry', 'Tile Setting']
    },
    {
      icon: '💻',
      title: 'Tech & IT Support',
      description: 'Get help with technology, repairs, and digital solutions.',
      subcategories: ['Computer Repair', 'Network Setup', 'Web Development', 'Photo Editing']
    },
    {
      icon: '🚚',
      title: 'Delivery & Errands',
      description: 'Convenient delivery and errand services for your busy lifestyle.',
      subcategories: ['Food Delivery', 'Grocery Shopping', 'Package Delivery', 'Errands']
    }
  ];

  const testimonials = [
    {
      name: 'Maria Santos',
      role: 'Service Seeker',
      avatar: '👩‍💼',
      text: 'Matimatch helped me find the perfect tutor for my daughter. The process was simple and the results were amazing!',
      rating: 5
    },
    {
      name: 'Juan Dela Cruz',
      role: 'Service Provider',
      avatar: '👨‍🔧',
      text: 'As a plumber, Matimatch has connected me with so many clients. My business has grown significantly!',
      rating: 5
    },
    {
      name: 'Ana Rodriguez',
      role: 'Service Seeker',
      avatar: '👩‍🏫',
      text: 'Found an excellent house cleaner through Matimatch. Professional, reliable, and trustworthy!',
      rating: 5
    }
  ];

  const features = [
    {
      icon: '🔍',
      title: 'Easy Discovery',
      description: 'Find the right service provider with our advanced search and filtering system.'
    },
    {
      icon: '⭐',
      title: 'Verified Providers',
      description: 'All service providers are verified and rated by real customers for quality assurance.'
    },
    {
      icon: '💬',
      title: 'Direct Communication',
      description: 'Chat directly with service providers to discuss your needs and expectations.'
    },
    {
      icon: '📍',
      title: 'Local Focus',
      description: 'Connecting people within Mati City, Davao Oriental for convenient local services.'
    },
    {
      icon: '💰',
      title: 'Transparent Pricing',
      description: 'See upfront pricing and compare rates to make informed decisions.'
    },
    {
      icon: '🛡️',
      title: 'Secure Platform',
      description: 'Your transactions and personal information are protected with advanced security.'
    }
  ];

  return (
    <div className={`landing-page ${isTransitioning ? 'page-transitioning' : ''}`}>
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="nav-container">
          <div className="nav-logo">
            <img src={matimatchLogo} alt="Matimatch" />
            <span>Matimatch</span>
          </div>
          <div className="nav-links">
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#testimonials">Reviews</a>
            <a href="#contact">Contact</a>
            <a href="/login" onClick={handleLoginClick} className="nav-login">
              {isTransitioning ? (
                <>
                  <span className="loading-spinner"></span>
                  Loading...
                </>
              ) : (
                'Login'
              )}
            </a>
            <Link to="/signup" className="nav-signup">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-text">
              <h1>
                Connecting <span className="highlight">Mati City</span><br />
                Through Quality Services
              </h1>
              <p className="hero-description">
                Your trusted local marketplace for finding skilled service providers 
                and connecting with customers who need your expertise. From home repairs 
                to personal care, we bring communities together.
              </p>
              <div className="hero-stats">
                {stats.map((stat, index) => (
                  <div key={index} className="stat-item">
                    <div className="stat-number">{stat.number}</div>
                    <div className="stat-label">{stat.label}</div>
                  </div>
                ))}
              </div>
              <div className="hero-buttons">
                <Link to="/signup" className="btn-primary">Find Services</Link>
                <Link to="/signup" className="btn-secondary">Offer Services</Link>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-image-placeholder">
                <div className="service-tools">
                  <div className="tool-icon tool-1">🔨</div>
                  <div className="tool-icon tool-2">✏️</div>
                  <div className="tool-icon tool-3">📚</div>
                  <div className="tool-icon tool-4">🔧</div>
                  <div className="tool-icon tool-5">💻</div>
                  <div className="tool-icon tool-6">🎨</div>
                  <div className="tool-icon tool-7">🚚</div>
                  <div className="tool-icon tool-8">💄</div>
                  <div className="tool-icon tool-9">🏠</div>
                </div>
                <div className="hero-text-overlay">
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="about-section">
        <div className="container">
          <div className="section-header">
            <h2>About <span className="highlight">Matimatch</span></h2>
            <p>Your trusted local service marketplace for Mati City</p>
          </div>
          <div className="about-content">
            <div className="about-story">
              <h3>Our Story</h3>
              <p>
                Matimatch was born from the vision of connecting the vibrant community of Mati City, 
                Davao Oriental. We recognized the challenge that skilled professionals and service 
                seekers faced in finding each other in our growing city. Our platform bridges this 
                gap by creating a trusted, local marketplace where quality services meet genuine needs.
              </p>
            </div>
            <div className="about-values">
              <h3>Our Values</h3>
              <div className="values-grid">
                <div className="value-item">
                  <div className="value-icon">🤝</div>
                  <h4>Trust</h4>
                  <p>Building reliable connections between verified service providers and customers.</p>
                </div>
                <div className="value-item">
                  <div className="value-icon">🏠</div>
                  <h4>Community</h4>
                  <p>Supporting local businesses and strengthening our Mati City community.</p>
                </div>
                <div className="value-item">
                  <div className="value-icon">⭐</div>
                  <h4>Quality</h4>
                  <p>Ensuring excellence in every service connection and customer experience.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="mission-section">
        <div className="container">
          <div className="mission-content">
            <div className="mission-item">
              <h2>Our Mission</h2>
              <p>
                To empower the people of Mati City by creating a trusted digital platform 
                that seamlessly connects service seekers with skilled local professionals, 
                fostering economic growth and community collaboration.
              </p>
            </div>
            <div className="mission-item">
              <h2>Our Vision</h2>
              <p>
                To be the leading service marketplace in Davao Oriental, where every 
                resident can easily access quality services and every skilled professional 
                can build a thriving business within their community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="services-section">
        <div className="container">
          <div className="section-header">
            <h2>Our <span className="highlight">Services</span></h2>
            <p>Discover a wide range of services tailored for Mati City residents</p>
          </div>
          <div className="services-grid">
            {services.map((service, index) => (
              <div key={index} className="service-card">
                <div className="service-icon">{service.icon}</div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <div className="service-tags">
                  {service.subcategories.map((tag, tagIndex) => (
                    <span key={tagIndex} className="service-tag">{tag}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2>Why Choose <span className="highlight">Matimatch</span>?</h2>
            <p>Everything you need for a seamless service experience</p>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>How It <span className="highlight">Works</span></h2>
            <p>Getting started is simple and straightforward</p>
          </div>
          <div className="steps-container">
            <div className="step-item">
              <div className="step-icon">🔍</div>
              <div className="step-content">
                <h3>Search & Browse</h3>
                <p>Find service providers by category, location, or specific skills you need. Use our advanced filters to narrow down your search.</p>
              </div>
              <div className="step-connector"></div>
            </div>
            <div className="step-item">
              <div className="step-icon">💬</div>
              <div className="step-content">
                <h3>Connect & Discuss</h3>
                <p>Contact providers directly through our secure messaging system to discuss your requirements and get detailed quotes.</p>
              </div>
              <div className="step-connector"></div>
            </div>
            <div className="step-item">
              <div className="step-icon">✅</div>
              <div className="step-content">
                <h3>Book & Enjoy</h3>
                <p>Schedule the service at your convenience and enjoy professional quality work from verified, trusted local providers.</p>
              </div>
            </div>
          </div>
          <div className="how-it-works-cta">
            <p>Ready to get started?</p>
            <Link to="/signup" className="btn-primary">Start Now</Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="testimonials-section">
        <div className="container">
          <div className="section-header">
            <h2>What Our <span className="highlight">Community</span> Says</h2>
            <p>Real reviews from real people in Mati City</p>
          </div>
          <div className="testimonials-grid">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="testimonial-card">
                <div className="testimonial-header">
                  <div className="testimonial-avatar">{testimonial.avatar}</div>
                  <div className="testimonial-info">
                    <h4>{testimonial.name}</h4>
                    <p>{testimonial.role}</p>
                    <div className="testimonial-rating">
                      {'⭐'.repeat(testimonial.rating)}
                    </div>
                  </div>
                </div>
                <p className="testimonial-text">"{testimonial.text}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Get Started?</h2>
            <p>Join thousands of satisfied customers and service providers in Mati City</p>
            <div className="cta-buttons">
              <Link to="/signup" className="btn-primary large">
                I Need Services
              </Link>
              <Link to="/signup" className="btn-secondary large">
                I Offer Services
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <div className="footer-logo">
                <img src={matimatchLogo} alt="Matimatch" />
                <h3>Matimatch</h3>
              </div>
              <p>Connecting Mati City through quality services and trusted professionals.</p>
            </div>
            <div className="footer-section">
              <h4>Services</h4>
              <ul>
                <li><a href="#services">Home Services</a></li>
                <li><a href="#services">Education</a></li>
                <li><a href="#services">Beauty Care</a></li>
                <li><a href="#services">Tech Support</a></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Company</h4>
              <ul>
                <li><a href="#about">About Us</a></li>
                <li><a href="#testimonials">Reviews</a></li>
                <li><a href="#contact">Contact</a></li>
                <li><a href="#">Privacy Policy</a></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Contact Info</h4>
              <ul>
                <li>📍 Mati City, Davao Oriental</li>
                <li>📞 +63 XXX XXX XXXX</li>
                <li>✉️ info@matimatch.com</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2024 Matimatch. All rights reserved. Made with ❤️ for Mati City</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;