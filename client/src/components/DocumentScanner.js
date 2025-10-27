import React, { useState } from 'react';
import { FaFolder, FaFileAlt, FaCheckCircle, FaExclamationCircle, FaDollarSign, FaTrash } from 'react-icons/fa';
import './DocumentScanner.css';

function DocumentScanner({ isOpen, onClose, onClientCreated }) {
  const [folderPath, setFolderPath] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResults, setScanResults] = useState(null);
  const [error, setError] = useState('');
  const [editableData, setEditableData] = useState(null);
  const [editableTransactions, setEditableTransactions] = useState([]);
  const [browsingFolder, setBrowsingFolder] = useState(false);

  const handleBrowseFolder = async () => {
    setBrowsingFolder(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/documents/browse-folder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success && data.path) {
        setFolderPath(data.path);
      } else if (data.cancelled) {
        // User cancelled the dialog
      } else {
        setError(data.message || 'Failed to open folder browser');
      }
    } catch (err) {
      console.error('Browse folder error:', err);
      setError('Failed to open folder browser');
    } finally {
      setBrowsingFolder(false);
    }
  };

  const handleScan = async () => {
    if (!folderPath.trim()) {
      setError('Please enter a folder path or browse for a folder');
      return;
    }

    setScanning(true);
    setError('');
    setScanResults(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/documents/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ folderPath: folderPath.trim() })
      });

      const data = await response.json();

      if (data.success) {
        setScanResults(data);
        setEditableData(data.clientInfo);
        setEditableTransactions(data.transactions || []);
      } else {
        setError(data.message || 'Failed to scan documents');
      }
    } catch (err) {
      console.error('Scan error:', err);
      setError('Failed to scan documents. Please check the path and try again.');
    } finally {
      setScanning(false);
    }
  };

  const handleCreateClient = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5500/api/documents/create-client', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          clientData: editableData,
          folderPath,
          transactions: editableTransactions
        })
      });

      const data = await response.json();

      if (data.success) {
        onClientCreated(data.client);
        handleClose();
      } else {
        setError(data.message || 'Failed to create client');
      }
    } catch (err) {
      console.error('Create client error:', err);
      setError('Failed to create client. Please try again.');
    }
  };

  const handleClose = () => {
    setFolderPath('');
    setScanResults(null);
    setEditableData(null);
    setEditableTransactions([]);
    setError('');
    onClose();
  };

  const handleDataChange = (field, value) => {
    setEditableData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleTransactionChange = (index, field, value) => {
    setEditableTransactions(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return updated;
    });
  };

  const handleRemoveTransaction = (index) => {
    setEditableTransactions(prev => prev.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  return (
    <div className="scanner-overlay" onClick={handleClose}>
      <div className="scanner-content" onClick={(e) => e.stopPropagation()}>
        <div className="scanner-header">
          <h2><FaFolder /> Scan Client Documents</h2>
          <button className="scanner-close" onClick={handleClose}>×</button>
        </div>

        <div className="scanner-body">
          {!scanResults ? (
            <>
              <div className="scanner-instructions">
                <p>Enter the path to a folder or ZIP file containing your client's documents:</p>
                <ul>
                  <li>Supports PDF, Word, Excel, and text files</li>
                  <li>Automatically extracts information from W2s, 1099s, and other tax forms</li>
                  <li>ZIP files will be automatically extracted and scanned</li>
                </ul>
              </div>

              <div className="form-group">
                <label htmlFor="folderPath">Folder or ZIP File Path</label>
                <div className="path-input-group">
                  <input
                    type="text"
                    id="folderPath"
                    value={folderPath}
                    onChange={(e) => setFolderPath(e.target.value)}
                    placeholder="C:\Users\YourName\Documents\ClientName"
                    className={error ? 'error' : ''}
                  />
                  <button
                    type="button"
                    className="btn-browse"
                    onClick={handleBrowseFolder}
                    disabled={browsingFolder}
                  >
                    <FaFolder /> {browsingFolder ? 'Opening...' : 'Browse'}
                  </button>
                </div>
                <span className="input-hint">Example: C:\Users\jizar\Documents\Client Folders\John Doe</span>
              </div>

              {error && (
                <div className="error-banner">
                  <FaExclamationCircle /> {error}
                </div>
              )}

              <div className="scanner-actions">
                <button className="btn-secondary" onClick={handleClose}>
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={handleScan}
                  disabled={scanning}
                >
                  {scanning ? 'Scanning...' : 'Scan Documents'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="scan-summary">
                <div className="summary-card">
                  <FaFileAlt className="summary-icon" />
                  <div>
                    <h3>{scanResults.filesFound}</h3>
                    <p>Files Found</p>
                  </div>
                </div>
                <div className="summary-card">
                  <FaCheckCircle className="summary-icon success" />
                  <div>
                    <h3>{scanResults.filesProcessed}</h3>
                    <p>Files Processed</p>
                  </div>
                </div>
              </div>

              <div className="extracted-data-section">
                <h3>Extracted Client Information</h3>
                <p className="section-hint">Review and edit the information before creating the client</p>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Name *</label>
                    <input
                      type="text"
                      value={editableData.name || ''}
                      onChange={(e) => handleDataChange('name', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={editableData.email || ''}
                      onChange={(e) => handleDataChange('email', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Phone</label>
                    <input
                      type="tel"
                      value={editableData.phone || ''}
                      onChange={(e) => handleDataChange('phone', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Company</label>
                    <input
                      type="text"
                      value={editableData.company || ''}
                      onChange={(e) => handleDataChange('company', e.target.value)}
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Address</label>
                    <input
                      type="text"
                      value={editableData.address || ''}
                      onChange={(e) => handleDataChange('address', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>City</label>
                    <input
                      type="text"
                      value={editableData.city || ''}
                      onChange={(e) => handleDataChange('city', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>State</label>
                    <input
                      type="text"
                      value={editableData.state || ''}
                      onChange={(e) => handleDataChange('state', e.target.value)}
                      maxLength="2"
                    />
                  </div>

                  <div className="form-group">
                    <label>ZIP Code</label>
                    <input
                      type="text"
                      value={editableData.zip || ''}
                      onChange={(e) => handleDataChange('zip', e.target.value)}
                    />
                  </div>

                  {editableData.ssn && (
                    <div className="form-group">
                      <label>SSN</label>
                      <input
                        type="text"
                        value={editableData.ssn || ''}
                        onChange={(e) => handleDataChange('ssn', e.target.value)}
                      />
                    </div>
                  )}

                  {editableData.income && (
                    <div className="form-group">
                      <label>Income</label>
                      <input
                        type="text"
                        value={editableData.income || ''}
                        onChange={(e) => handleDataChange('income', e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {scanResults.documents && scanResults.documents.length > 0 && (
                  <div className="documents-list">
                    <h4>Documents Found ({scanResults.documents.length})</h4>
                    <ul>
                      {scanResults.documents.slice(0, 5).map((doc, index) => (
                        <li key={index}>
                          <FaFileAlt /> {doc.name}
                          {doc.processed && <FaCheckCircle className="doc-success" />}
                        </li>
                      ))}
                      {scanResults.documents.length > 5 && (
                        <li className="more-docs">... and {scanResults.documents.length - 5} more</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              {editableTransactions && editableTransactions.length > 0 && (
                <div className="transactions-section">
                  <h3><FaDollarSign /> Transactions Found ({editableTransactions.length})</h3>
                  <p className="section-hint">Review and edit transactions before creating the client</p>

                  <div className="transactions-list">
                    {editableTransactions.map((txn, index) => (
                      <div key={index} className="transaction-item">
                        <div className="transaction-header">
                          <span className={`transaction-badge ${txn.status}`}>
                            {txn.type === 'invoice' ? 'Invoice' : 'Payment'}
                          </span>
                          <button
                            className="btn-remove-transaction"
                            onClick={() => handleRemoveTransaction(index)}
                            title="Remove transaction"
                          >
                            <FaTrash />
                          </button>
                        </div>

                        <div className="transaction-fields">
                          <div className="form-group">
                            <label>Amount</label>
                            <input
                              type="number"
                              step="0.01"
                              value={txn.amount}
                              onChange={(e) => handleTransactionChange(index, 'amount', parseFloat(e.target.value))}
                            />
                          </div>

                          <div className="form-group">
                            <label>Status</label>
                            <select
                              value={txn.status}
                              onChange={(e) => handleTransactionChange(index, 'status', e.target.value)}
                            >
                              <option value="paid">Paid</option>
                              <option value="pending">Pending</option>
                              <option value="overdue">Overdue</option>
                            </select>
                          </div>

                          <div className="form-group full-width">
                            <label>Description</label>
                            <input
                              type="text"
                              value={txn.description}
                              onChange={(e) => handleTransactionChange(index, 'description', e.target.value)}
                            />
                          </div>

                          <div className="form-group">
                            <label>Date</label>
                            <input
                              type="text"
                              value={txn.date || ''}
                              onChange={(e) => handleTransactionChange(index, 'date', e.target.value)}
                              placeholder="MM/DD/YYYY"
                            />
                          </div>

                          <div className="form-group">
                            <label>Category</label>
                            <select
                              value={txn.category}
                              onChange={(e) => handleTransactionChange(index, 'category', e.target.value)}
                            >
                              <option value="invoice">Invoice</option>
                              <option value="payment">Payment</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                        </div>

                        {txn.linkedFiles && txn.linkedFiles.length > 0 && (
                          <div className="transaction-files">
                            <small>Linked to: {txn.linkedFiles[0].name}</small>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="error-banner">
                  <FaExclamationCircle /> {error}
                </div>
              )}

              <div className="scanner-actions">
                <button className="btn-secondary" onClick={() => setScanResults(null)}>
                  Back
                </button>
                <button
                  className="btn-primary"
                  onClick={handleCreateClient}
                  disabled={!editableData.name || !editableData.email}
                >
                  Create Client
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default DocumentScanner;
