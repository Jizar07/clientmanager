import React, { useState, useEffect } from 'react';
import { FaTimes, FaEdit, FaEnvelope, FaPhone, FaBuilding, FaMapMarkerAlt, FaFileAlt, FaDollarSign, FaInfoCircle, FaFilePdf, FaFileWord, FaFileExcel, FaFile, FaPlus, FaTrash } from 'react-icons/fa';
import './ClientDetail.css';

function ClientDetail({ client, isOpen, onClose, onEdit }) {
  const [activeTab, setActiveTab] = useState('info');
  const [transactions, setTransactions] = useState([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [fileView, setFileView] = useState('type'); // 'type', 'status', 'timeline'
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [newTransaction, setNewTransaction] = useState({
    amount: '',
    type: 'invoice',
    status: 'pending',
    date: new Date().toISOString().split('T')[0],
    description: '',
    category: 'invoice'
  });

  useEffect(() => {
    if (isOpen && client && activeTab === 'transactions') {
      loadTransactions();
    }
  }, [isOpen, client, activeTab]);

  const loadTransactions = async () => {
    setLoadingTransactions(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/transactions?clientId=${client.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setTransactions(data.transactions);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoadingTransactions(false);
    }
  };

  const handleOpenFile = async (filePath) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/files/open', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ filePath })
      });

      const data = await response.json();
      if (!data.success) {
        alert(data.message || 'Failed to open file');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert('Failed to open file');
    }
  };

  const handleAddTransaction = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newTransaction,
          clientId: client.id
        })
      });

      const data = await response.json();
      if (data.success) {
        setTransactions([...transactions, data.transaction]);
        setShowAddTransaction(false);
        setNewTransaction({
          amount: '',
          type: 'invoice',
          status: 'pending',
          date: new Date().toISOString().split('T')[0],
          description: '',
          category: 'invoice'
        });
      }
    } catch (error) {
      console.error('Error adding transaction:', error);
      alert('Failed to add transaction');
    }
  };

  const handleDeleteTransaction = async (transactionId) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/transactions/${transactionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setTransactions(transactions.filter(t => t.id !== transactionId));
      }
    } catch (error) {
      console.error('Error deleting transaction:', error);
      alert('Failed to delete transaction');
    }
  };

  if (!isOpen || !client) return null;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getFileIcon = (extension) => {
    switch (extension?.toLowerCase()) {
      case '.pdf':
        return <FaFilePdf className="file-icon pdf" />;
      case '.doc':
      case '.docx':
        return <FaFileWord className="file-icon word" />;
      case '.xls':
      case '.xlsx':
        return <FaFileExcel className="file-icon excel" />;
      default:
        return <FaFile className="file-icon" />;
    }
  };

  const groupFilesByType = () => {
    if (!client.documents || client.documents.length === 0) return {};

    const grouped = {};
    client.documents.forEach(doc => {
      const type = doc.type || 'other';
      if (!grouped[type]) {
        grouped[type] = [];
      }
      grouped[type].push(doc);
    });
    return grouped;
  };

  const sortFilesByDate = () => {
    if (!client.documents || client.documents.length === 0) return [];

    // Sort by filename (assuming date might be in filename)
    return [...client.documents].sort((a, b) => {
      return b.name.localeCompare(a.name);
    });
  };

  const calculateTotals = () => {
    const paid = transactions.filter(t => t.status === 'paid').reduce((sum, t) => sum + t.amount, 0);
    const pending = transactions.filter(t => t.status === 'pending').reduce((sum, t) => sum + t.amount, 0);
    const overdue = transactions.filter(t => t.status === 'overdue').reduce((sum, t) => sum + t.amount, 0);

    return { paid, pending, overdue, total: paid + pending + overdue };
  };

  const totals = calculateTotals();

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

        <div className="detail-tabs">
          <button
            className={`tab-button ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <FaInfoCircle /> Info
          </button>
          <button
            className={`tab-button ${activeTab === 'files' ? 'active' : ''}`}
            onClick={() => setActiveTab('files')}
          >
            <FaFileAlt /> Files {client.documents && `(${client.documents.length})`}
          </button>
          <button
            className={`tab-button ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => setActiveTab('transactions')}
          >
            <FaDollarSign /> Transactions {transactions.length > 0 && `(${transactions.length})`}
          </button>
        </div>

        <div className="detail-body">
          {activeTab === 'info' && (
            <>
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
            </>
          )}

          {activeTab === 'files' && (
            <div className="files-tab">
              {!client.documents || client.documents.length === 0 ? (
                <div className="empty-state">
                  <FaFileAlt className="empty-icon" />
                  <h3>No files found</h3>
                  <p>This client doesn't have any documents yet.</p>
                </div>
              ) : (
                <>
                  <div className="files-header">
                    <h3>Documents ({client.documents.length})</h3>
                    <div className="view-switcher">
                      <button
                        className={fileView === 'type' ? 'active' : ''}
                        onClick={() => setFileView('type')}
                      >
                        By Type
                      </button>
                      <button
                        className={fileView === 'timeline' ? 'active' : ''}
                        onClick={() => setFileView('timeline')}
                      >
                        Timeline
                      </button>
                    </div>
                  </div>

                  {fileView === 'type' && (
                    <div className="files-by-type">
                      {Object.entries(groupFilesByType()).map(([type, files]) => (
                        <div key={type} className="file-type-group">
                          <h4 className="file-type-header">
                            {type.toUpperCase()} Files ({files.length})
                          </h4>
                          <div className="files-list">
                            {files.map((file, index) => (
                              <div
                                key={index}
                                className="file-item"
                                onClick={() => handleOpenFile(file.path)}
                              >
                                {getFileIcon(file.type)}
                                <div className="file-info">
                                  <div className="file-name">{file.name}</div>
                                  <div className="file-path">{file.path}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {fileView === 'timeline' && (
                    <div className="files-timeline">
                      {sortFilesByDate().map((file, index) => (
                        <div
                          key={index}
                          className="file-item"
                          onClick={() => handleOpenFile(file.path)}
                        >
                          {getFileIcon(file.type)}
                          <div className="file-info">
                            <div className="file-name">{file.name}</div>
                            <div className="file-path">{file.path}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="transactions-tab">
              {loadingTransactions ? (
                <div className="loading-state">Loading transactions...</div>
              ) : (
                <>
                  {transactions.length > 0 && (
                    <div className="transaction-summary">
                      <div className="summary-item paid">
                        <span className="summary-label">Paid</span>
                        <span className="summary-value">${totals.paid.toFixed(2)}</span>
                      </div>
                      <div className="summary-item pending">
                        <span className="summary-label">Pending</span>
                        <span className="summary-value">${totals.pending.toFixed(2)}</span>
                      </div>
                      <div className="summary-item overdue">
                        <span className="summary-label">Overdue</span>
                        <span className="summary-value">${totals.overdue.toFixed(2)}</span>
                      </div>
                      <div className="summary-item total">
                        <span className="summary-label">Total</span>
                        <span className="summary-value">${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  <div className="transactions-header">
                    <h3>Transaction History</h3>
                    <button
                      className="btn-add-transaction"
                      onClick={() => setShowAddTransaction(!showAddTransaction)}
                    >
                      <FaPlus /> Add Transaction
                    </button>
                  </div>

                  {showAddTransaction && (
                    <div className="add-transaction-form">
                      <div className="form-row">
                        <div className="form-group">
                          <label>Amount</label>
                          <input
                            type="number"
                            step="0.01"
                            value={newTransaction.amount}
                            onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                            placeholder="0.00"
                          />
                        </div>
                        <div className="form-group">
                          <label>Type</label>
                          <select
                            value={newTransaction.type}
                            onChange={(e) => setNewTransaction({ ...newTransaction, type: e.target.value })}
                          >
                            <option value="invoice">Invoice</option>
                            <option value="payment">Payment</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Status</label>
                          <select
                            value={newTransaction.status}
                            onChange={(e) => setNewTransaction({ ...newTransaction, status: e.target.value })}
                          >
                            <option value="paid">Paid</option>
                            <option value="pending">Pending</option>
                            <option value="overdue">Overdue</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Date</label>
                          <input
                            type="date"
                            value={newTransaction.date}
                            onChange={(e) => setNewTransaction({ ...newTransaction, date: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Description</label>
                        <input
                          type="text"
                          value={newTransaction.description}
                          onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
                          placeholder="Transaction description"
                        />
                      </div>
                      <div className="form-actions">
                        <button className="btn-cancel" onClick={() => setShowAddTransaction(false)}>
                          Cancel
                        </button>
                        <button
                          className="btn-save"
                          onClick={handleAddTransaction}
                          disabled={!newTransaction.amount}
                        >
                          Add Transaction
                        </button>
                      </div>
                    </div>
                  )}

                  {transactions.length === 0 ? (
                    <div className="empty-state">
                      <FaDollarSign className="empty-icon" />
                      <h3>No transactions yet</h3>
                      <p>Add your first transaction to start tracking payments.</p>
                    </div>
                  ) : (
                    <div className="transactions-list-detail">
                      {transactions.map((txn) => (
                        <div key={txn.id} className="transaction-card">
                          <div className="transaction-card-header">
                            <div>
                              <span className={`transaction-badge ${txn.status}`}>
                                {txn.status}
                              </span>
                              <span className="transaction-type">
                                {txn.type === 'invoice' ? 'Invoice' : 'Payment'}
                              </span>
                            </div>
                            <button
                              className="btn-delete-small"
                              onClick={() => handleDeleteTransaction(txn.id)}
                              title="Delete transaction"
                            >
                              <FaTrash />
                            </button>
                          </div>
                          <div className="transaction-card-body">
                            <div className="transaction-amount">
                              ${txn.amount.toFixed(2)}
                            </div>
                            <div className="transaction-description">
                              {txn.description || 'No description'}
                            </div>
                            <div className="transaction-date">
                              {new Date(txn.date).toLocaleDateString()}
                            </div>
                            {txn.linkedFiles && txn.linkedFiles.length > 0 && (
                              <div className="transaction-files-link">
                                <FaFileAlt /> Linked to: {txn.linkedFiles[0].name}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClientDetail;
