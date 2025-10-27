import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaPlus, FaSearch, FaEdit, FaTrash, FaEye, FaFolderOpen } from 'react-icons/fa';
import ClientModal from '../components/ClientModal';
import ClientDetail from '../components/ClientDetail';
import DocumentScanner from '../components/DocumentScanner';
import './Clients.css';

function Clients() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/clients', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setClients(data.clients);
      }
    } catch (error) {
      console.error('Failed to fetch clients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClient = () => {
    setSelectedClient(null);
    setIsModalOpen(true);
  };

  const handleViewClient = (client) => {
    setSelectedClient(client);
    setIsDetailOpen(true);
  };

  const handleEditClient = (client) => {
    setSelectedClient(client);
    setIsDetailOpen(false);
    setIsModalOpen(true);
  };

  const handleSaveClient = (savedClient) => {
    if (selectedClient) {
      setClients(clients.map(c => c.id === savedClient.id ? savedClient : c));
    } else {
      setClients([...clients, savedClient]);
    }
  };

  const handleClientCreatedFromScan = (newClient) => {
    setClients([...clients, newClient]);
  };

  const handleDelete = async (clientId) => {
    if (!window.confirm('Are you sure you want to delete this client?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/clients/${clientId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setClients(clients.filter(c => c.id !== clientId));
      }
    } catch (error) {
      console.error('Failed to delete client:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          client.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || client.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="clients-page">
        <div className="loading">Loading clients...</div>
      </div>
    );
  }

  return (
    <div className="clients-page-wrapper">
      <nav className="dashboard-nav">
        <div className="dashboard-logo-container">
          {user?.logo && (
            <img src={user.logo} alt="Company Logo" className="dashboard-logo-img" />
          )}
          <h1 className="dashboard-logo">
            {user?.businessInfo?.businessName || 'ClientManager'}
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

      <div className="clients-page">
        <div className="clients-header">
          <h1>Clients</h1>
          <div className="header-actions">
            <button className="btn-scan" onClick={() => setIsScannerOpen(true)}>
              <FaFolderOpen /> Scan Documents
            </button>
            <button className="btn-primary" onClick={handleAddClient}>
              <FaPlus /> Add Manually
            </button>
          </div>
        </div>

      <div className="clients-filters">
        <div className="search-box">
          <FaSearch />
          <input
            type="text"
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="status-filter">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {filteredClients.length === 0 ? (
        <div className="empty-state">
          <h2>No clients found</h2>
          <p>Get started by adding your first client</p>
          <button className="btn-primary" onClick={handleAddClient}>
            <FaPlus /> Add Your First Client
          </button>
        </div>
      ) : (
        <div className="clients-grid">
          {filteredClients.map(client => (
            <div key={client.id} className="client-card">
              <div className="client-card-header">
                <h3>{client.name}</h3>
                <span className={`status-badge ${client.status}`}>
                  {client.status}
                </span>
              </div>
              <div className="client-card-body">
                {client.company && (
                  <div className="client-info">
                    <strong>Company:</strong> {client.company}
                  </div>
                )}
                <div className="client-info">
                  <strong>Email:</strong> {client.email}
                </div>
                {client.phone && (
                  <div className="client-info">
                    <strong>Phone:</strong> {client.phone}
                  </div>
                )}
                {client.city && client.state && (
                  <div className="client-info">
                    <strong>Location:</strong> {client.city}, {client.state}
                  </div>
                )}
              </div>
              <div className="client-card-actions">
                <button
                  className="btn-icon"
                  title="View Details"
                  onClick={() => handleViewClient(client)}
                >
                  <FaEye />
                </button>
                <button
                  className="btn-icon"
                  title="Edit Client"
                  onClick={() => handleEditClient(client)}
                >
                  <FaEdit />
                </button>
                <button
                  className="btn-icon btn-danger"
                  title="Delete Client"
                  onClick={() => handleDelete(client.id)}
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ClientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveClient}
        client={selectedClient}
      />

      <ClientDetail
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        onEdit={handleEditClient}
        client={selectedClient}
      />

      <DocumentScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onClientCreated={handleClientCreatedFromScan}
      />
      </div>
    </div>
  );
}

export default Clients;
