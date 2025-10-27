import React from 'react';
import './LandingPage.css';
import featuresData from '../data/features.json';
import pricingData from '../data/pricing.json';
import PayPalButton from './PayPalButton';

function LandingPage() {
  const { features } = featuresData;
  const { pricingPlans } = pricingData;

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <header className="hero">
        <nav className="navbar">
          <div className="logo">ClientManager</div>
          <div className="nav-buttons">
            <button className="btn-secondary">Login</button>
            <button className="btn-primary">Sign Up</button>
          </div>
        </nav>

        <div className="hero-content">
          <h1 className="hero-title">
            Manage Your Clients<br />
            <span className="gradient-text">Smarter & Faster</span>
          </h1>
          <p className="hero-subtitle">
            The ultimate browser-based client management solution with AI-powered organization,
            bank-level security, and full customization for your business.
          </p>
          <div className="hero-cta">
            <button className="btn-large btn-primary">Start Free Trial</button>
            <button className="btn-large btn-outline">Watch Demo</button>
          </div>
          <p className="hero-note">No credit card required • 7-day free trial</p>
        </div>
      </header>

      {/* Features Section */}
      <section className="features" id="features">
        <div className="container">
          <h2 className="section-title">Powerful Features for Modern Businesses</h2>
          <p className="section-subtitle">
            Everything you need to manage clients efficiently and securely
          </p>

          <div className="features-grid">
            {features.map((feature) => (
              <div key={feature.id} className="feature-card">
                <div className={`feature-icon icon-${feature.icon}`}>
                  {getIcon(feature.icon)}
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="pricing" id="pricing">
        <div className="container">
          <h2 className="section-title">Simple, Transparent Pricing</h2>
          <p className="section-subtitle">
            Choose the perfect plan for your business. All plans include a 7-day free trial.
          </p>

          <div className="pricing-grid">
            {pricingPlans.map((plan) => (
              <div
                key={plan.id}
                className={`pricing-card ${plan.highlighted ? 'highlighted' : ''}`}
              >
                {plan.highlighted && <div className="badge">Most Popular</div>}
                <h3 className="plan-name">{plan.name}</h3>
                <div className="plan-price">
                  <span className="currency">$</span>
                  <span className="amount">{plan.price}</span>
                  <span className="duration">/{plan.duration}</span>
                </div>
                <p className="plan-description">{plan.description}</p>

                <ul className="plan-features">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="plan-feature">
                      <span className="checkmark">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                {plan.paypalButtonId ? (
                  <PayPalButton
                    buttonId={plan.paypalButtonId}
                    planName={plan.name}
                  />
                ) : (
                  <button className={`btn-plan ${plan.highlighted ? 'btn-primary' : 'btn-outline'}`}>
                    {plan.cta}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <h2 className="cta-title">Ready to Transform Your Client Management?</h2>
          <p className="cta-subtitle">
            Join thousands of businesses already using ClientManager
          </p>
          <button className="btn-large btn-primary">Start Your Free Trial</button>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <h4>ClientManager</h4>
              <p>Your trusted client management solution</p>
            </div>
            <div className="footer-section">
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#pricing">Pricing</a>
              <a href="#demo">Demo</a>
            </div>
            <div className="footer-section">
              <h4>Support</h4>
              <a href="#help">Help Center</a>
              <a href="#contact">Contact</a>
              <a href="#docs">Documentation</a>
            </div>
            <div className="footer-section">
              <h4>Legal</h4>
              <a href="#privacy">Privacy Policy</a>
              <a href="#terms">Terms of Service</a>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2025 ClientManager. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Helper function to render icons (can be replaced with icon library)
function getIcon(iconName) {
  const icons = {
    upload: '📤',
    lock: '🔒',
    palette: '🎨',
    database: '🗄️',
    admin: '👨‍💼',
    users: '👥'
  };
  return <span style={{ fontSize: '2rem' }}>{icons[iconName] || '⭐'}</span>;
}

export default LandingPage;
