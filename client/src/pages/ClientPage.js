import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaEdit, FaEnvelope, FaPhone, FaBuilding, FaMapMarkerAlt, FaFileAlt, FaDollarSign, FaInfoCircle, FaSync } from 'react-icons/fa';
import FileManager from '../components/FileManager';
import TransactionManager from '../components/TransactionManager';
import './ClientPage.css';

function ClientPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    loadClient();
  }, [id]);

  const loadClient = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/clients/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setClient(data.client);
      } else {
        alert('Client not found');
        navigate('/clients');
      }
    } catch (error) {
      console.error('Error loading client:', error);
      alert('Failed to load client');
      navigate('/clients');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadClient();
    setRefreshKey(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="client-page-loading">
        <div className="loading-spinner"></div>
        <p>Loading client...</p>
      </div>
    );
  }

  if (!client) {
    return null;
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="client-page">
      {/* Header */}
      <div className="client-page-header">
        <button className="btn-back" onClick={() => navigate('/clients')}>
          <FaArrowLeft /> Back to Clients
        </button>

        <div className="client-header-info">
          <div className="client-avatar-large">
            {client.name.charAt(0).toUpperCase()}
          </div>
          <div className="client-title">
            <h1>{client.name}</h1>
            <span className={`status-badge ${client.status}`}>
              {client.status}
            </span>
          </div>
        </div>

        <div className="client-header-actions">
          <button className="btn-refresh" onClick={handleRefresh}>
            <FaSync /> Refresh
          </button>
          <button className="btn-edit-client" onClick={() => {/* TODO: Edit modal */}}>
            <FaEdit /> Edit Client
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="client-page-tabs">
        <button
          className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          <FaInfoCircle /> Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'files' ? 'active' : ''}`}
          onClick={() => setActiveTab('files')}
        >
          <FaFileAlt /> Files {client.documents && `(${client.documents.length})`}
        </button>
        <button
          className={`tab-btn ${activeTab === 'transactions' ? 'active' : ''}`}
          onClick={() => setActiveTab('transactions')}
        >
          <FaDollarSign /> Transactions
        </button>
      </div>

      {/* Content Area */}
      <div className="client-page-content">
        {activeTab === 'info' && (
          <div className="client-overview">
            <div className="info-section">
              <h2>Contact Information</h2>
              <div className="info-grid">
                <div className="info-item">
                  <FaEnvelope className="info-icon" />
                  <div>
                    <span className="info-label">Email</span>
                    <a href={`mailto:${client.email}`} className="info-value">
                      {client.email}
                    </a>
                  </div>
                </div>

                {client.phone && (
                  <div className="info-item">
                    <FaPhone className="info-icon" />
                    <div>
                      <span className="info-label">Phone</span>
                      <a href={`tel:${client.phone}`} className="info-value">
                        {client.phone}
                      </a>
                    </div>
                  </div>
                )}

                {client.company && (
                  <div className="info-item">
                    <FaBuilding className="info-icon" />
                    <div>
                      <span className="info-label">Company</span>
                      <span className="info-value">{client.company}</span>
                    </div>
                  </div>
                )}

                {(client.address || client.city || client.state || client.zip) && (
                  <div className="info-item">
                    <FaMapMarkerAlt className="info-icon" />
                    <div>
                      <span className="info-label">Address</span>
                      <div className="info-value">
                        {client.address && <div>{client.address}</div>}
                        {(client.city || client.state || client.zip) && (
                          <div>
                            {[client.city, client.state, client.zip].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {client.notes && (
              <div className="info-section">
                <h2>Notes</h2>
                <div className="client-notes">
                  {client.notes}
                </div>
              </div>
            )}

            <div className="info-section">
              <h2>Timeline</h2>
              <div className="timeline">
                <div className="timeline-item">
                  <div className="timeline-dot"></div>
                  <div>
                    <span className="timeline-label">Created</span>
                    <span className="timeline-value">{formatDate(client.createdAt)}</span>
                  </div>
                </div>
                {client.updatedAt && client.updatedAt !== client.createdAt && (
                  <div className="timeline-item">
                    <div className="timeline-dot"></div>
                    <div>
                      <span className="timeline-label">Last Updated</span>
                      <span className="timeline-value">{formatDate(client.updatedAt)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'files' && (
          <FileManager
            client={client}
            onUpdate={handleRefresh}
            key={refreshKey}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionManager
            client={client}
            onUpdate={handleRefresh}
            key={refreshKey}
          />
        )}
      </div>
    </div>
  );
}

export default ClientPage;
