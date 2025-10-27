import React from 'react';
import { FaTimes, FaEdit, FaEnvelope, FaPhone, FaBuilding, FaMapMarkerAlt } from 'react-icons/fa';
import './ClientDetail.css';

function ClientDetail({ client, isOpen, onClose, onEdit }) {
  if (!isOpen || !client) return null;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="detail-overlay" onClick={onClose}>
      <div className="detail-content" onClick={(e) => e.stopPropagation()}>
        <div className="detail-header">
          <div className="detail-header-left">
            <div className="detail-avatar">
              {client.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2>{client.name}</h2>
              <span className={`status-badge ${client.status}`}>
                {client.status}
              </span>
            </div>
          </div>
          <div className="detail-header-actions">
            <button className="btn-icon-detail" onClick={() => onEdit(client)}>
              <FaEdit /> Edit
            </button>
            <button className="detail-close" onClick={onClose}>
              <FaTimes />
            </button>
          </div>
        </div>

        <div className="detail-body">
          <div className="detail-section">
            <h3>Contact Information</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-icon">
                  <FaEnvelope />
                </div>
                <div className="detail-item-content">
                  <span className="detail-label">Email</span>
                  <a href={`mailto:${client.email}`} className="detail-value-link">
                    {client.email}
                  </a>
                </div>
              </div>

              {client.phone && (
                <div className="detail-item">
                  <div className="detail-icon">
                    <FaPhone />
                  </div>
                  <div className="detail-item-content">
                    <span className="detail-label">Phone</span>
                    <a href={`tel:${client.phone}`} className="detail-value-link">
                      {client.phone}
                    </a>
                  </div>
                </div>
              )}

              {client.company && (
                <div className="detail-item">
                  <div className="detail-icon">
                    <FaBuilding />
                  </div>
                  <div className="detail-item-content">
                    <span className="detail-label">Company</span>
                    <span className="detail-value">{client.company}</span>
                  </div>
                </div>
              )}

              {(client.address || client.city || client.state || client.zip) && (
                <div className="detail-item">
                  <div className="detail-icon">
                    <FaMapMarkerAlt />
                  </div>
                  <div className="detail-item-content">
                    <span className="detail-label">Address</span>
                    <span className="detail-value">
                      {client.address && <div>{client.address}</div>}
                      {(client.city || client.state || client.zip) && (
                        <div>
                          {[client.city, client.state, client.zip].filter(Boolean).join(', ')}
                        </div>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {client.notes && (
            <div className="detail-section">
              <h3>Notes</h3>
              <div className="detail-notes">
                {client.notes}
              </div>
            </div>
          )}

          <div className="detail-section">
            <h3>Timeline</h3>
            <div className="detail-timeline">
              <div className="timeline-item">
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <span className="timeline-label">Created</span>
                  <span className="timeline-value">{formatDate(client.createdAt)}</span>
                </div>
              </div>
              {client.updatedAt && client.updatedAt !== client.createdAt && (
                <div className="timeline-item">
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <span className="timeline-label">Last Updated</span>
                    <span className="timeline-value">{formatDate(client.updatedAt)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClientDetail;
