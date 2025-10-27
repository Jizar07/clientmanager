import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Confetti from 'react-confetti';
import { FaBuilding, FaImage, FaUsers, FaUserPlus, FaUserShield, FaCheckCircle } from 'react-icons/fa';
import './Welcome.css';

function Welcome() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [currentStep, setCurrentStep] = useState(1);
  const [showConfetti, setShowConfetti] = useState(false);
  const [onboardingData, setOnboardingData] = useState({
    // Step 2: Business Info
    businessName: user.company || '',
    address: '',
    city: '',
    state: '',
    zip: '',
    phone: '',
    email: user.email || '',

    // Step 3: Logo
    logo: null,
    logoPreview: null,

    // Step 4: Teams
    teams: [],

    // Step 5: Employees
    employees: [],

    // Step 6: Roles
    roleAssignments: []
  });

  const totalSteps = 6;

  // Auto-save whenever data changes
  useEffect(() => {
    if (currentStep > 1) {
      saveProgress();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboardingData]);

  const saveProgress = async () => {
    try {
      const token = localStorage.getItem('token');
      await fetch('http://localhost:5500/api/onboarding/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          step: currentStep,
          data: onboardingData
        })
      });
    } catch (error) {
      console.error('Save error:', error);
    }
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      // Completed!
      completeOnboarding();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const completeOnboarding = async () => {
    setShowConfetti(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/onboarding/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(onboardingData)
      });

      const data = await response.json();

      // Update localStorage with the new user data that includes onboardingCompleted: true
      if (data.success && data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      // Wait for confetti then redirect
      setTimeout(() => {
        navigate('/dashboard');
      }, 3000);
    } catch (error) {
      console.error('Complete error:', error);
    }
  };

  const updateData = (field, value) => {
    setOnboardingData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <WelcomeCard user={user} onNext={handleNext} />;
      case 2:
        return <BusinessInfoCard data={onboardingData} updateData={updateData} onNext={handleNext} onBack={handleBack} />;
      case 3:
        return <LogoUploadCard data={onboardingData} updateData={updateData} onNext={handleNext} onBack={handleBack} />;
      case 4:
        return <TeamsCard data={onboardingData} updateData={updateData} onNext={handleNext} onBack={handleBack} />;
      case 5:
        return <EmployeesCard data={onboardingData} updateData={updateData} onNext={handleNext} onBack={handleBack} />;
      case 6:
        return <RolesCard data={onboardingData} updateData={updateData} onNext={completeOnboarding} onBack={handleBack} />;
      default:
        return null;
    }
  };

  return (
    <div className="welcome-container">
      {showConfetti && <Confetti recycle={false} numberOfPieces={500} />}

      <div className="welcome-header">
        <h1 className="welcome-logo">ClientManager</h1>
        <div className="welcome-progress">
          <div className="progress-text">Step {currentStep} of {totalSteps}</div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="welcome-content">
        {renderStep()}
      </div>

      <div className="welcome-steps-indicator">
        {[1, 2, 3, 4, 5, 6].map(step => (
          <div
            key={step}
            className={`step-dot ${currentStep === step ? 'active' : ''} ${currentStep > step ? 'completed' : ''}`}
          >
            {currentStep > step && <FaCheckCircle />}
          </div>
        ))}
      </div>
    </div>
  );
}

// Card 1: Welcome Message
function WelcomeCard({ user, onNext }) {
  return (
    <div className="onboarding-card welcome-card">
      <div className="card-icon-large">👋</div>
      <h1>Welcome to ClientManager, {user.fullName}!</h1>
      <p className="card-subtitle">
        Let's get your account set up in just a few steps. This will only take a few minutes.
      </p>

      <div className="welcome-features">
        <div className="welcome-feature">
          <FaBuilding /> Set up your business
        </div>
        <div className="welcome-feature">
          <FaImage /> Upload your logo
        </div>
        <div className="welcome-feature">
          <FaUsers /> Create teams
        </div>
        <div className="welcome-feature">
          <FaUserPlus /> Add employees
        </div>
        <div className="welcome-feature">
          <FaUserShield /> Assign roles
        </div>
      </div>

      <button className="btn-primary btn-large" onClick={onNext}>
        Let's Get Started!
      </button>
    </div>
  );
}

// Card 2: Business Information
function BusinessInfoCard({ data, updateData, onNext, onBack }) {
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!data.businessName) newErrors.businessName = 'Business name is required';
    if (!data.phone) newErrors.phone = 'Phone number is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      onNext();
    }
  };

  return (
    <div className="onboarding-card">
      <div className="card-icon"><FaBuilding /></div>
      <h2>Business Information</h2>
      <p className="card-subtitle">Tell us about your company</p>

      <div className="form-grid">
        <div className="form-group full-width">
          <label>Business Name *</label>
          <input
            type="text"
            value={data.businessName}
            onChange={(e) => updateData('businessName', e.target.value)}
            placeholder="Your Company Name"
            className={errors.businessName ? 'error' : ''}
          />
          {errors.businessName && <span className="error-text">{errors.businessName}</span>}
        </div>

        <div className="form-group full-width">
          <label>Street Address</label>
          <input
            type="text"
            value={data.address}
            onChange={(e) => updateData('address', e.target.value)}
            placeholder="123 Main Street"
          />
        </div>

        <div className="form-group">
          <label>City</label>
          <input
            type="text"
            value={data.city}
            onChange={(e) => updateData('city', e.target.value)}
            placeholder="New York"
          />
        </div>

        <div className="form-group">
          <label>State</label>
          <input
            type="text"
            value={data.state}
            onChange={(e) => updateData('state', e.target.value)}
            placeholder="NY"
            maxLength="2"
          />
        </div>

        <div className="form-group">
          <label>ZIP Code</label>
          <input
            type="text"
            value={data.zip}
            onChange={(e) => updateData('zip', e.target.value)}
            placeholder="10001"
            maxLength="5"
          />
        </div>

        <div className="form-group">
          <label>Phone Number *</label>
          <input
            type="tel"
            value={data.phone}
            onChange={(e) => updateData('phone', e.target.value)}
            placeholder="(555) 123-4567"
            className={errors.phone ? 'error' : ''}
          />
          {errors.phone && <span className="error-text">{errors.phone}</span>}
        </div>

        <div className="form-group full-width">
          <label>Email</label>
          <input
            type="email"
            value={data.email}
            onChange={(e) => updateData('email', e.target.value)}
            placeholder="contact@company.com"
          />
        </div>
      </div>

      <div className="card-actions">
        <button className="btn-secondary" onClick={onBack}>Back</button>
        <button className="btn-primary" onClick={handleNext}>Continue</button>
      </div>
    </div>
  );
}

// Card 3: Logo Upload (Placeholder - will be enhanced)
function LogoUploadCard({ data, updateData, onNext, onBack }) {
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      updateData('logo', file);
      const reader = new FileReader();
      reader.onloadend = () => {
        updateData('logoPreview', reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="onboarding-card">
      <div className="card-icon"><FaImage /></div>
      <h2>Upload Your Logo</h2>
      <p className="card-subtitle">Add your brand identity</p>

      <div className="logo-upload-zone">
        {data.logoPreview ? (
          <div className="logo-preview">
            <img src={data.logoPreview} alt="Logo preview" />
            <button className="btn-secondary btn-small" onClick={() => {
              updateData('logo', null);
              updateData('logoPreview', null);
            }}>
              Change Logo
            </button>
          </div>
        ) : (
          <div className="upload-placeholder">
            <FaImage size={48} />
            <p>Drag & drop your logo here</p>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
              id="logo-upload"
            />
            <label htmlFor="logo-upload" className="btn-secondary">
              Browse Files
            </label>
            <small>PNG, JPG, SVG up to 5MB</small>
          </div>
        )}
      </div>

      <div className="card-actions">
        <button className="btn-secondary" onClick={onBack}>Back</button>
        <button className="btn-primary" onClick={onNext}>
          {data.logo ? 'Continue' : 'Skip for Now'}
        </button>
      </div>
    </div>
  );
}

// Card 4: Teams (Simplified)
function TeamsCard({ data, updateData, onNext, onBack }) {
  const [newTeam, setNewTeam] = useState('');

  const addTeam = () => {
    if (newTeam.trim()) {
      updateData('teams', [...data.teams, { id: Date.now(), name: newTeam, color: '#667eea' }]);
      setNewTeam('');
    }
  };

  const removeTeam = (id) => {
    updateData('teams', data.teams.filter(t => t.id !== id));
  };

  return (
    <div className="onboarding-card">
      <div className="card-icon"><FaUsers /></div>
      <h2>Create Teams</h2>
      <p className="card-subtitle">Organize your company structure</p>

      <div className="team-input-group">
        <input
          type="text"
          value={newTeam}
          onChange={(e) => setNewTeam(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addTeam()}
          placeholder="Enter team name (e.g., Sales, Marketing)"
        />
        <button className="btn-primary" onClick={addTeam}>Add Team</button>
      </div>

      <div className="teams-list">
        {data.teams.map(team => (
          <div key={team.id} className="team-item">
            <span className="team-color" style={{ background: team.color }} />
            <span className="team-name">{team.name}</span>
            <button className="btn-remove" onClick={() => removeTeam(team.id)}>×</button>
          </div>
        ))}
        {data.teams.length === 0 && (
          <p className="empty-state">No teams yet. Add your first team above!</p>
        )}
      </div>

      <div className="card-actions">
        <button className="btn-secondary" onClick={onBack}>Back</button>
        <button className="btn-primary" onClick={onNext}>
          {data.teams.length > 0 ? 'Continue' : 'Skip for Now'}
        </button>
      </div>
    </div>
  );
}

// Card 5: Employees (Simplified)
function EmployeesCard({ data, updateData, onNext, onBack }) {
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '' });

  const addEmployee = () => {
    if (newEmployee.name && newEmployee.email) {
      updateData('employees', [...data.employees, { id: Date.now(), ...newEmployee }]);
      setNewEmployee({ name: '', email: '' });
    }
  };

  const removeEmployee = (id) => {
    updateData('employees', data.employees.filter(e => e.id !== id));
  };

  return (
    <div className="onboarding-card">
      <div className="card-icon"><FaUserPlus /></div>
      <h2>Add Employees</h2>
      <p className="card-subtitle">Invite your team members</p>

      <div className="employee-form">
        <input
          type="text"
          value={newEmployee.name}
          onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
          placeholder="Employee name"
        />
        <input
          type="email"
          value={newEmployee.email}
          onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
          placeholder="email@company.com"
        />
        <button className="btn-primary" onClick={addEmployee}>Add</button>
      </div>

      <div className="employees-list">
        {data.employees.map(emp => (
          <div key={emp.id} className="employee-item">
            <div>
              <div className="employee-name">{emp.name}</div>
              <div className="employee-email">{emp.email}</div>
            </div>
            <button className="btn-remove" onClick={() => removeEmployee(emp.id)}>×</button>
          </div>
        ))}
        {data.employees.length === 0 && (
          <p className="empty-state">No employees added yet</p>
        )}
      </div>

      <div className="card-actions">
        <button className="btn-secondary" onClick={onBack}>Back</button>
        <button className="btn-primary" onClick={onNext}>
          {data.employees.length > 0 ? 'Continue' : 'Skip for Now'}
        </button>
      </div>
    </div>
  );
}

// Card 6: Roles Assignment (Simplified)
function RolesCard({ data, updateData, onNext, onBack }) {
  return (
    <div className="onboarding-card">
      <div className="card-icon"><FaUserShield /></div>
      <h2>Assign Roles</h2>
      <p className="card-subtitle">Set permissions for your team</p>

      <div className="roles-summary">
        <div className="summary-stat">
          <div className="stat-number">{data.teams.length}</div>
          <div className="stat-label">Teams Created</div>
        </div>
        <div className="summary-stat">
          <div className="stat-number">{data.employees.length}</div>
          <div className="stat-label">Employees Added</div>
        </div>
      </div>

      <div className="completion-message">
        <FaCheckCircle size={64} color="#10b981" />
        <h3>You're All Set!</h3>
        <p>Your workspace is ready. You can assign detailed roles later from the dashboard.</p>
      </div>

      <div className="card-actions">
        <button className="btn-secondary" onClick={onBack}>Back</button>
        <button className="btn-primary btn-large" onClick={onNext}>
          Complete Setup
        </button>
      </div>
    </div>
  );
}

export default Welcome;
