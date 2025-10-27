import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      console.log('Profile data received:', data);
      if (data.success) {
        console.log('Setting profile:', data.profile);
        setProfile(data.profile);
        // Update user state with fresh data
        setUser(data.profile);
        localStorage.setItem('user', JSON.stringify(data.profile));
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="dashboard-logo-container">
          {profile?.logo && (
            <img src={profile.logo} alt="Company Logo" className="dashboard-logo-img" />
          )}
          <h1 className="dashboard-logo">
            {profile?.businessInfo?.businessName || 'ClientManager'}
          </h1>
        </div>
        <div className="dashboard-nav-center">
          <button className="nav-link" onClick={() => navigate('/dashboard')}>Dashboard</button>
          <button className="nav-link" onClick={() => navigate('/clients')}>Clients</button>
        </div>
        <div className="dashboard-nav-right">
          <span className="user-name">
            Welcome, {user.fullName || 'User'}!
            {user.isAdmin && <span className="admin-badge">👑 ADMIN</span>}
          </span>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      <div className="dashboard-content">
        {user.isAdmin && (
          <div className="admin-banner">
            <span className="admin-icon">👑</span>
            <div>
              <h3>Administrator Access</h3>
              <p>You have full access to all features and unlimited subscription</p>
            </div>
          </div>
        )}

        {!user.onboardingCompleted && (
          <div className="setup-banner">
            <div className="setup-content">
              <div className="setup-icon">🚀</div>
              <div className="setup-text">
                <h3>Complete Your Setup</h3>
                <p>Set up your business information, logo, teams, and employees to get started</p>
              </div>
              <button className="btn-setup" onClick={() => navigate('/welcome')}>
                Start Setup
              </button>
            </div>
          </div>
        )}

        <div className="dashboard-hero">
          <h1>Welcome to Your Dashboard</h1>
          <p>Your client management system is being set up...</p>
        </div>

        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="card-icon">👥</div>
            <h3>Teams</h3>
            <p className="card-value">{profile?.teams?.length || 0}</p>
            <p className="card-label">Total Teams</p>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">👨‍💼</div>
            <h3>Employees</h3>
            <p className="card-value">{profile?.employees?.length || 0}</p>
            <p className="card-label">Team Members</p>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">⏰</div>
            <h3>{user.isAdmin ? 'Subscription' : 'Trial Days'}</h3>
            <p className="card-value">{user.isAdmin ? '∞' : '7'}</p>
            <p className="card-label">{user.isAdmin ? 'Unlimited' : 'Days Remaining'}</p>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">✨</div>
            <h3>Status</h3>
            <p className="card-value">{user.isAdmin ? 'Admin' : 'Active'}</p>
            <p className="card-label">Account Status</p>
          </div>
        </div>

        {profile?.businessInfo && (
          <div className="info-section">
            <h2>Business Information</h2>
            <div className="info-grid">
              <div className="info-card">
                <div className="info-icon">🏢</div>
                <div className="info-content">
                  <h3>Company</h3>
                  <p>{profile.businessInfo.businessName}</p>
                </div>
              </div>
              {profile.businessInfo.address && (
                <div className="info-card">
                  <div className="info-icon">📍</div>
                  <div className="info-content">
                    <h3>Address</h3>
                    <p>{profile.businessInfo.address}</p>
                    {(profile.businessInfo.city || profile.businessInfo.state || profile.businessInfo.zip) && (
                      <p className="info-subtext">
                        {[profile.businessInfo.city, profile.businessInfo.state, profile.businessInfo.zip].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {profile.businessInfo.phone && (
                <div className="info-card">
                  <div className="info-icon">📞</div>
                  <div className="info-content">
                    <h3>Phone</h3>
                    <p>{profile.businessInfo.phone}</p>
                  </div>
                </div>
              )}
              {profile.businessInfo.email && (
                <div className="info-card">
                  <div className="info-icon">📧</div>
                  <div className="info-content">
                    <h3>Email</h3>
                    <p>{profile.businessInfo.email}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {profile?.teams && profile.teams.length > 0 && (
          <div className="teams-section">
            <h2>Your Teams</h2>
            <div className="teams-grid">
              {profile.teams.map(team => (
                <div key={team.id} className="team-card">
                  <div className="team-color-bar" style={{ background: team.color }}></div>
                  <div className="team-icon">👥</div>
                  <h3>{team.name}</h3>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile?.employees && profile.employees.length > 0 && (
          <div className="employees-section">
            <h2>Team Members</h2>
            <div className="employees-grid">
              {profile.employees.map(employee => (
                <div key={employee.id} className="employee-card">
                  <div className="employee-avatar">
                    {employee.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="employee-info">
                    <h3>{employee.name}</h3>
                    <p>{employee.email}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="coming-soon-section">
          <h2>🚧 More Features Coming Soon</h2>
          <p>We're building amazing features for you:</p>
          <ul>
            <li>Client Management</li>
            <li>File Upload & Organization</li>
            <li>Team Collaboration</li>
            <li>Advanced Analytics</li>
            <li>Custom Branding</li>
          </ul>
          <p className="coming-soon-note">Check back soon for updates!</p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
