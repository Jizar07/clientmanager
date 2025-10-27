import React, { useState, useEffect } from 'react';
import { FaPlus, FaDollarSign, FaTrash, FaEdit, FaEye, FaFilePdf, FaFileWord, FaFileExcel, FaFile, FaPaperclip, FaTimes, FaFilter, FaSearch, FaSync } from 'react-icons/fa';
import './TransactionManager.css';

// Format number with commas and decimals
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

function TransactionManager({ client, onUpdate }) {
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [newTxn, setNewTxn] = useState({
    amount: '',
    type: 'invoice',
    status: 'pending',
    date: new Date().toISOString().split('T')[0],
    description: '',
    category: 'payment'
  });
  const [editTxn, setEditTxn] = useState(null);

  useEffect(() => {
    loadTransactions();
  }, [client]);

  useEffect(() => {
    applyFilters();
  }, [transactions, searchQuery, filterStatus, filterCategory]);

  const applyFilters = () => {
    let filtered = [...transactions];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(txn =>
        txn.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        txn.amount.toString().includes(searchQuery)
      );
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(txn => txn.status === filterStatus);
    }

    // Category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(txn => txn.category === filterCategory);
    }

    setFilteredTransactions(filtered);
  };

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/transactions?clientId=${client.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setTransactions(data.transactions);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...newTxn, clientId: client.id })
      });
      const data = await response.json();
      if (data.success) {
        setTransactions([...transactions, data.transaction]);
        setShowAdd(false);
        setNewTxn({
          amount: '',
          type: 'invoice',
          status: 'pending',
          date: new Date().toISOString().split('T')[0],
          description: ''
        });
      }
    } catch (error) {
      console.error('Error adding transaction:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/transactions/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setTransactions(transactions.filter(t => t.id !== id));
        setShowDetailModal(false);
      }
    } catch (error) {
      console.error('Error deleting transaction:', error);
    }
  };

  const handleRescan = async () => {
    if (!window.confirm('This will delete all existing transactions and re-analyze all files. Continue?')) {
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/transactions/rescan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ clientId: client.id })
      });

      const data = await response.json();

      if (data.success) {
        alert(`Successfully rescanned! Created ${data.transactionsCreated} transactions.`);
        // Reload transactions
        await loadTransactions();
      } else {
        alert(`Rescan failed: ${data.message}`);
      }
    } catch (error) {
      console.error('Error rescanning:', error);
      alert('Failed to rescan transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (txn) => {
    setSelectedTxn(txn);
    setShowDetailModal(true);
  };

  const handleEdit = (txn) => {
    setEditTxn({
      ...txn,
      date: txn.date ? new Date(txn.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
    });
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const handleUpdateTransaction = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5500/api/transactions/${editTxn.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editTxn)
      });
      const data = await response.json();
      if (data.success) {
        setTransactions(transactions.map(t => t.id === editTxn.id ? data.transaction : t));
        setShowEditModal(false);
        setEditTxn(null);
      }
    } catch (error) {
      console.error('Error updating transaction:', error);
    }
  };

  const handleOpenFile = async (file) => {
    try {
      console.log('Opening file:', file);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/files/open', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ filePath: file.path })
      });

      const data = await response.json();
      console.log('Open file response:', data);

      if (!response.ok) {
        alert(`Failed to open file: ${data.message || 'Unknown error'}`);
      } else if (data.success) {
        console.log('File opened successfully');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert(`Failed to open file: ${error.message}`);
    }
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    if (ext === 'pdf') return <FaFilePdf style={{color: '#dc2626'}} />;
    if (['doc', 'docx'].includes(ext)) return <FaFileWord style={{color: '#2563eb'}} />;
    if (['xls', 'xlsx'].includes(ext)) return <FaFileExcel style={{color: '#16a34a'}} />;
    return <FaFile />;
  };

  const calculateTotals = () => {
    const paid = transactions.filter(t => t.status === 'paid').reduce((sum, t) => sum + t.amount, 0);
    const pending = transactions.filter(t => t.status === 'pending').reduce((sum, t) => sum + t.amount, 0);
    const overdue = transactions.filter(t => t.status === 'overdue').reduce((sum, t) => sum + t.amount, 0);
    return { paid, pending, overdue, total: paid + pending + overdue };
  };

  const totals = calculateTotals();

  if (loading) return <div className="txn-loading">Loading transactions...</div>;

  return (
    <div className="transaction-manager">
      <div className="txn-summary">
        <div className="summary-card paid">
          <span className="summary-label">Paid</span>
          <span className="summary-amount">{formatCurrency(totals.paid)}</span>
        </div>
        <div className="summary-card pending">
          <span className="summary-label">Pending</span>
          <span className="summary-amount">{formatCurrency(totals.pending)}</span>
        </div>
        <div className="summary-card overdue">
          <span className="summary-label">Overdue</span>
          <span className="summary-amount">{formatCurrency(totals.overdue)}</span>
        </div>
        <div className="summary-card total">
          <span className="summary-label">Total</span>
          <span className="summary-amount">{formatCurrency(totals.total)}</span>
        </div>
      </div>

      <div className="txn-header">
        <h2>Transactions</h2>
        <div className="txn-header-actions">
          <button
            className="btn-rescan"
            onClick={handleRescan}
            disabled={loading}
          >
            <FaSync /> {loading ? 'Rescanning...' : 'Rescan Files'}
          </button>
          <button className="btn-add-txn" onClick={() => setShowAdd(!showAdd)}>
            <FaPlus /> Add Transaction
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="txn-filters">
        <div className="search-box">
          <FaSearch />
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
        </select>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="all">All Categories</option>
          <option value="payment">Payment</option>
          <option value="invoice">Invoice</option>
          <option value="expense">Expense</option>
          <option value="refund">Refund</option>
        </select>
      </div>

      {showAdd && (
        <div className="add-txn-form">
          <div className="form-row">
            <input
              type="number"
              step="0.01"
              placeholder="Amount"
              value={newTxn.amount}
              onChange={(e) => setNewTxn({ ...newTxn, amount: e.target.value })}
            />
            <select value={newTxn.type} onChange={(e) => setNewTxn({ ...newTxn, type: e.target.value })}>
              <option value="invoice">Invoice</option>
              <option value="payment">Payment</option>
            </select>
            <select value={newTxn.status} onChange={(e) => setNewTxn({ ...newTxn, status: e.target.value })}>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
            </select>
            <input
              type="date"
              value={newTxn.date}
              onChange={(e) => setNewTxn({ ...newTxn, date: e.target.value })}
            />
          </div>
          <input
            type="text"
            placeholder="Description"
            value={newTxn.description}
            onChange={(e) => setNewTxn({ ...newTxn, description: e.target.value })}
            className="full-width"
          />
          <div className="form-actions">
            <button className="btn-cancel" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="btn-save" onClick={handleAdd} disabled={!newTxn.amount}>Add</button>
          </div>
        </div>
      )}

      <div className="txn-list">
        {filteredTransactions.length === 0 ? (
          <div className="empty-txn">
            <FaDollarSign className="empty-icon" />
            <p>{transactions.length === 0 ? 'No transactions yet' : 'No transactions match your filters'}</p>
          </div>
        ) : (
          filteredTransactions.map(txn => (
            <div key={txn.id} className="txn-card" onClick={() => handleViewDetails(txn)}>
              <div className="txn-header-row">
                <span className={`txn-badge ${txn.status}`}>{txn.status}</span>
                {txn.category && <span className={`txn-category ${txn.category}`}>{txn.category}</span>}
                {txn.linkedFiles && txn.linkedFiles.length > 0 && (
                  <span className="txn-file-count">
                    <FaPaperclip /> {txn.linkedFiles.length}
                  </span>
                )}
              </div>
              <div className="txn-amount">{formatCurrency(txn.amount)}</div>
              <div className="txn-description">{txn.description || 'No description'}</div>
              <div className="txn-date">{new Date(txn.date).toLocaleDateString()}</div>
              <div className="txn-card-actions">
                <button className="btn-view" onClick={(e) => { e.stopPropagation(); handleViewDetails(txn); }}>
                  <FaEye /> View Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedTxn && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal-content txn-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Transaction Details</h3>
              <button className="btn-close" onClick={() => setShowDetailModal(false)}>
                <FaTimes />
              </button>
            </div>

            <div className="txn-detail-body">
              <div className="detail-section">
                <div className="detail-amount">{formatCurrency(selectedTxn.amount)}</div>
                <div className="detail-badges">
                  <span className={`txn-badge ${selectedTxn.status}`}>{selectedTxn.status}</span>
                  {selectedTxn.category && <span className={`txn-category ${selectedTxn.category}`}>{selectedTxn.category}</span>}
                </div>
              </div>

              <div className="detail-section">
                <label>Description:</label>
                <p>{selectedTxn.description || 'No description'}</p>
              </div>

              <div className="detail-row">
                <div className="detail-item">
                  <label>Type:</label>
                  <p>{selectedTxn.type}</p>
                </div>
                <div className="detail-item">
                  <label>Date:</label>
                  <p>{new Date(selectedTxn.date).toLocaleDateString()}</p>
                </div>
              </div>

              {selectedTxn.notes && (
                <div className="detail-section">
                  <label>Notes:</label>
                  <p>{selectedTxn.notes}</p>
                </div>
              )}

              {selectedTxn.linkedFiles && selectedTxn.linkedFiles.length > 0 && (
                <div className="detail-section">
                  <label>Linked Files ({selectedTxn.linkedFiles.length}):</label>
                  <div className="linked-files-list">
                    {selectedTxn.linkedFiles.map((file, idx) => (
                      <div key={idx} className="linked-file-item" onClick={() => handleOpenFile(file)}>
                        {getFileIcon(file.name)}
                        <span className="file-name">{file.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button className="btn-edit" onClick={() => handleEdit(selectedTxn)}>
                <FaEdit /> Edit
              </button>
              <button className="btn-delete" onClick={() => handleDelete(selectedTxn.id)}>
                <FaTrash /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editTxn && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Edit Transaction</h3>
            <div className="add-txn-form">
              <div className="form-row">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Amount"
                  value={editTxn.amount}
                  onChange={(e) => setEditTxn({ ...editTxn, amount: parseFloat(e.target.value) })}
                />
                <select value={editTxn.status} onChange={(e) => setEditTxn({ ...editTxn, status: e.target.value })}>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="overdue">Overdue</option>
                </select>
                <input
                  type="date"
                  value={editTxn.date}
                  onChange={(e) => setEditTxn({ ...editTxn, date: e.target.value })}
                />
              </div>
              <input
                type="text"
                placeholder="Description"
                value={editTxn.description}
                onChange={(e) => setEditTxn({ ...editTxn, description: e.target.value })}
                className="full-width"
              />
              <div className="form-actions">
                <button className="btn-cancel" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button className="btn-save" onClick={handleUpdateTransaction}>Update</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TransactionManager;
