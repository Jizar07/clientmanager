const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const storage = require('./data/storage');
const documentScanner = require('./services/documentScanner');
const folderDialog = require('./services/folderDialog');
const fileOrganizer = require('./services/fileOrganizer');
const { exec } = require('child_process');
const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();

// Configure multer for file uploads
const uploadDir = path.join(__dirname, 'uploads');
if (!fsSync.existsSync(uploadDir)) {
  fsSync.mkdirSync(uploadDir, { recursive: true });
}

const storage_multer = multer.diskStorage({
  destination: function (req, file, cb) {
    const clientId = req.body.clientId || 'unknown';
    const clientDir = path.join(uploadDir, clientId);
    if (!fsSync.existsSync(clientDir)) {
      fsSync.mkdirSync(clientDir, { recursive: true });
    }
    cb(null, clientDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, name + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage_multer,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// JWT Secret (in production, use environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Initialize admin account if it doesn't exist
const initializeAdmin = async () => {
  const existingAdmin = storage.getUserByEmail('jizar07@gmail.com');

  if (!existingAdmin) {
    const adminPassword = await bcrypt.hash('Sunamu07@cm', 10);
    const admin = {
      id: 'admin-001',
      fullName: 'Jizar (Admin)',
      email: 'jizar07@gmail.com',
      password: adminPassword,
      company: 'ClientManager',
      role: 'admin',
      isAdmin: true,
      subscription: 'unlimited',
      createdAt: new Date().toISOString(),
      trialEndsAt: null,
      onboardingCompleted: false
    };
    storage.addUser(admin);
    console.log('✅ Admin account created: jizar07@gmail.com / Sunamu07@cm');
  } else {
    console.log('✅ Admin account already exists');
  }
};

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Signup endpoint
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { fullName, email, password, company } = req.body;

    // Validation
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if user already exists
    const existingUser = storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = {
      id: Date.now().toString(),
      fullName,
      email,
      password: hashedPassword,
      company: company || '',
      createdAt: new Date().toISOString(),
      trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      onboardingCompleted: false
    };

    storage.addUser(user);

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
});

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user
    const user = storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message: 'Login successful',
      token,
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
});

// Verify token middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Protected route example
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = storage.getUserById(req.user.userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

// Save onboarding progress
app.post('/api/onboarding/save', authenticateToken, (req, res) => {
  try {
    const { step, data } = req.body;
    const userId = req.user.userId;

    // Store the onboarding data for this user
    const progress = {
      step,
      data,
      lastUpdated: new Date().toISOString()
    };

    storage.saveOnboardingProgress(userId, progress);

    res.json({
      message: 'Progress saved',
      success: true
    });
  } catch (error) {
    console.error('Save onboarding error:', error);
    res.status(500).json({ message: 'Failed to save progress' });
  }
});

// Complete onboarding
app.post('/api/onboarding/complete', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const data = req.body;

    // Find user
    const user = storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user with onboarding data
    const updates = {
      onboardingCompleted: true,
      onboardingCompletedAt: new Date().toISOString(),
      businessInfo: {
        businessName: data.businessName,
        address: data.address,
        city: data.city,
        state: data.state,
        zip: data.zip,
        phone: data.phone,
        email: data.email
      },
      logo: data.logoPreview,
      teams: data.teams,
      employees: data.employees
    };

    storage.updateUser(userId, updates);

    // Clean up temporary onboarding data
    storage.deleteOnboardingProgress(userId);

    // Get updated user
    const updatedUser = storage.getUserById(userId);
    const { password: _, ...userWithoutPassword } = updatedUser;

    res.json({
      message: 'Onboarding completed successfully',
      success: true,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Complete onboarding error:', error);
    res.status(500).json({ message: 'Failed to complete onboarding' });
  }
});

// Get onboarding progress
app.get('/api/onboarding/progress', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const user = storage.getUserById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user has completed onboarding
    if (user.onboardingCompleted) {
      return res.json({
        completed: true,
        completedAt: user.onboardingCompletedAt
      });
    }

    // Return saved progress if exists
    const progress = storage.getOnboardingProgress(userId);
    if (progress) {
      return res.json({
        completed: false,
        step: progress.step,
        data: progress.data,
        lastUpdated: progress.lastUpdated
      });
    }

    // No progress yet
    res.json({
      completed: false,
      step: 1,
      data: null
    });
  } catch (error) {
    console.error('Get onboarding progress error:', error);
    res.status(500).json({ message: 'Failed to retrieve progress' });
  }
});

// Get user profile with all data
app.get('/api/user/profile', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const user = storage.getUserById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Return full user profile (without password)
    const { password: _, ...userProfile } = user;

    res.json({
      success: true,
      profile: userProfile
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Failed to retrieve profile' });
  }
});

// Client Management Endpoints

// Get all clients for the authenticated user
app.get('/api/clients', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const clients = storage.getClients(userId);

    res.json({
      success: true,
      clients
    });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ message: 'Failed to retrieve clients' });
  }
});

// Get a specific client by ID
app.get('/api/clients/:id', authenticateToken, (req, res) => {
  try {
    const clientId = req.params.id;
    const client = storage.getClientById(clientId);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Verify client belongs to user
    if (client.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      success: true,
      client
    });
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({ message: 'Failed to retrieve client' });
  }
});

// Create a new client
app.post('/api/clients', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, email, phone, company, address, city, state, zip, notes, status } = req.body;

    // Validation
    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required' });
    }

    const client = {
      id: Date.now().toString(),
      userId,
      name,
      email,
      phone: phone || '',
      company: company || '',
      address: address || '',
      city: city || '',
      state: state || '',
      zip: zip || '',
      notes: notes || '',
      status: status || 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    storage.addClient(client);

    res.status(201).json({
      success: true,
      message: 'Client created successfully',
      client
    });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({ message: 'Failed to create client' });
  }
});

// Update a client
app.put('/api/clients/:id', authenticateToken, (req, res) => {
  try {
    const clientId = req.params.id;
    const client = storage.getClientById(clientId);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Verify client belongs to user
    if (client.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { name, email, phone, company, address, city, state, zip, notes, status } = req.body;

    const updates = {
      name: name || client.name,
      email: email || client.email,
      phone: phone !== undefined ? phone : client.phone,
      company: company !== undefined ? company : client.company,
      address: address !== undefined ? address : client.address,
      city: city !== undefined ? city : client.city,
      state: state !== undefined ? state : client.state,
      zip: zip !== undefined ? zip : client.zip,
      notes: notes !== undefined ? notes : client.notes,
      status: status || client.status
    };

    storage.updateClient(clientId, updates);

    const updatedClient = storage.getClientById(clientId);

    res.json({
      success: true,
      message: 'Client updated successfully',
      client: updatedClient
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ message: 'Failed to update client' });
  }
});

// Delete a client
app.delete('/api/clients/:id', authenticateToken, (req, res) => {
  try {
    const clientId = req.params.id;
    const client = storage.getClientById(clientId);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Verify client belongs to user
    if (client.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    storage.deleteClient(clientId);

    res.json({
      success: true,
      message: 'Client deleted successfully'
    });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ message: 'Failed to delete client' });
  }
});

// Document Scanning Endpoints

// Open native folder browser dialog
app.post('/api/documents/browse-folder', authenticateToken, async (req, res) => {
  try {
    const result = await folderDialog.openFolderDialog();

    if (result.cancelled) {
      return res.json({
        success: false,
        cancelled: true,
        message: 'Folder selection cancelled'
      });
    }

    res.json({
      success: true,
      path: result.path,
      cancelled: false
    });
  } catch (error) {
    console.error('Folder dialog error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to open folder browser',
      error: error.message
    });
  }
});

// Scan folder or ZIP file for documents
app.post('/api/documents/scan', authenticateToken, async (req, res) => {
  try {
    const { folderPath } = req.body;

    if (!folderPath) {
      return res.status(400).json({ message: 'Folder path is required' });
    }

    // Scan the folder
    const files = await documentScanner.scanFolder(folderPath);

    // Process each file
    const processedDocuments = [];
    let successCount = 0;
    let errorCount = 0;

    for (const file of files) {
      const processed = await documentScanner.processFile(file);
      processedDocuments.push(processed);

      if (processed.processed) {
        successCount++;
        console.log(`✓ Processed: ${file.name}`);
      } else {
        errorCount++;
        console.log(`✗ Failed: ${file.name} - ${processed.error || 'Unknown error'}`);
      }
    }

    console.log(`\nProcessing complete: ${successCount} succeeded, ${errorCount} failed out of ${files.length} total`);

    // Extract client information from all documents
    const clientInfo = documentScanner.extractClientInfo(processedDocuments);

    // Extract transaction information from documents
    const transactions = documentScanner.extractTransactionInfo(processedDocuments);

    res.json({
      success: true,
      filesFound: files.length,
      filesProcessed: processedDocuments.filter(d => d.processed).length,
      clientInfo,
      transactions,
      documents: processedDocuments.map(d => ({
        name: d.file,
        path: d.path,
        extension: d.extension,
        processed: d.processed
      }))
    });
  } catch (error) {
    console.error('Document scan error:', error);
    res.status(500).json({
      message: 'Failed to scan documents',
      error: error.message
    });
  }
});

// Create client from scanned documents
app.post('/api/documents/create-client', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientData, folderPath, transactions } = req.body;

    if (!clientData.name || !clientData.email) {
      return res.status(400).json({ message: 'Name and email are required' });
    }

    const client = {
      id: Date.now().toString(),
      userId,
      name: clientData.name,
      email: clientData.email,
      phone: clientData.phone || '',
      company: clientData.company || '',
      address: clientData.address || '',
      city: clientData.city || '',
      state: clientData.state || '',
      zip: clientData.zip || '',
      notes: clientData.notes || '',
      status: clientData.status || 'active',
      ssn: clientData.ssn || '',
      income: clientData.income || '',
      documentPath: folderPath || '',
      documents: clientData.documents || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    storage.addClient(client);

    // Create transactions if provided
    const createdTransactions = [];
    if (transactions && transactions.length > 0) {
      for (const txn of transactions) {
        const transaction = {
          id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
          clientId: client.id,
          userId,
          amount: txn.amount,
          type: txn.type,
          status: txn.status,
          date: txn.date || new Date().toISOString(),
          description: txn.description || '',
          category: txn.category || 'other',
          linkedFiles: txn.linkedFiles || [],
          notes: txn.notes || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        storage.addTransaction(transaction);
        createdTransactions.push(transaction);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Client created from scanned documents',
      client,
      transactions: createdTransactions
    });
  } catch (error) {
    console.error('Create client from documents error:', error);
    res.status(500).json({ message: 'Failed to create client' });
  }
});

// File Management Endpoints

// Open local file in default application
app.post('/api/files/open', authenticateToken, async (req, res) => {
  try {
    const { filePath } = req.body;

    if (!filePath) {
      return res.status(400).json({ message: 'File path is required' });
    }

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: 'File not found',
        error: 'The file may have been moved or deleted'
      });
    }

    // Open file with default application (Windows)
    const command = `start "" "${filePath}"`;

    exec(command, (error) => {
      if (error) {
        console.error('Error opening file:', error);
        return res.status(500).json({
          success: false,
          message: 'Failed to open file',
          error: error.message
        });
      }
    });

    // Don't wait for exec to complete, respond immediately
    res.json({
      success: true,
      message: 'File opened successfully'
    });

  } catch (error) {
    console.error('Open file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to open file',
      error: error.message
    });
  }
});

// Upload files to client folder
app.post('/api/files/upload', authenticateToken, upload.array('files', 20), async (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientId } = req.body;

    if (!clientId) {
      return res.status(400).json({ message: 'Client ID is required' });
    }

    // Verify client belongs to user
    const client = storage.getClientById(clientId);
    if (!client || client.userId !== userId) {
      return res.status(404).json({ message: 'Client not found' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    // Determine the client's folder path from existing documents
    let clientFolderPath = null;
    if (client.documents && client.documents.length > 0) {
      // Get the folder path from the first document
      const firstDocPath = client.documents[0].path;
      clientFolderPath = path.dirname(firstDocPath);
    }

    // If no existing documents, create a folder in Downloads with client name
    if (!clientFolderPath) {
      const downloadsPath = path.join(require('os').homedir(), 'Downloads');
      clientFolderPath = path.join(downloadsPath, client.name);

      // Create the folder if it doesn't exist
      if (!fsSync.existsSync(clientFolderPath)) {
        fsSync.mkdirSync(clientFolderPath, { recursive: true });
      }
    }

    // Move uploaded files from temp location to client folder
    const uploadedFiles = [];
    for (const file of req.files) {
      const targetPath = path.join(clientFolderPath, file.originalname);

      // Move file from temp to target location
      fsSync.renameSync(file.path, targetPath);

      const ext = path.extname(file.originalname);
      uploadedFiles.push({
        name: file.originalname,
        path: targetPath,
        type: ext,
        size: file.size,
        dateModified: new Date().toISOString()
      });
    }

    // Add files to client's document list
    const updatedDocuments = [...(client.documents || []), ...uploadedFiles];

    // Update client in storage
    const updatedClient = {
      ...client,
      documents: updatedDocuments
    };

    storage.updateClient(clientId, updatedClient);

    res.json({
      success: true,
      message: `${uploadedFiles.length} file(s) uploaded successfully`,
      files: uploadedFiles
    });

  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload files',
      error: error.message
    });
  }
});

// Analyze files for organization (preview changes)
app.post('/api/files/analyze-organization', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientId } = req.body;

    if (!clientId) {
      return res.status(400).json({ message: 'Client ID is required' });
    }

    // Verify client belongs to user
    const client = storage.getClientById(clientId);
    if (!client || client.userId !== userId) {
      return res.status(404).json({ message: 'Client not found' });
    }

    if (!client.documents || client.documents.length === 0) {
      return res.status(400).json({ message: 'No documents to organize' });
    }

    // Analyze files and propose organization structure
    const analysis = await fileOrganizer.analyzeFiles(client.documents, client.name);

    res.json({
      success: true,
      analysis
    });

  } catch (error) {
    console.error('File analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze files',
      error: error.message
    });
  }
});

// Execute file organization
app.post('/api/files/organize', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientId, proposedChanges } = req.body;

    if (!clientId) {
      return res.status(400).json({ message: 'Client ID is required' });
    }

    if (!proposedChanges || proposedChanges.length === 0) {
      return res.status(400).json({ message: 'No changes to apply' });
    }

    // Verify client belongs to user
    const client = storage.getClientById(clientId);
    if (!client || client.userId !== userId) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Determine client folder path
    let clientFolderPath = null;
    if (client.documents && client.documents.length > 0) {
      const firstDocPath = client.documents[0].path;
      clientFolderPath = path.dirname(firstDocPath);
    }

    if (!clientFolderPath) {
      return res.status(400).json({ message: 'Cannot determine client folder path' });
    }

    // Execute the organization
    const results = await fileOrganizer.executeOrganization(proposedChanges, clientFolderPath);

    // Update client documents with new paths
    // Start with existing documents and update only the ones that were moved
    const updatedDocuments = client.documents.map(doc => {
      // Find if this document was successfully moved
      const successItem = results.success.find(s => s.originalPath === doc.path);

      if (successItem) {
        // Update with new path and metadata
        return {
          name: path.basename(successItem.newPath),
          path: successItem.newPath,
          type: path.extname(successItem.newPath),
          size: doc.size || 0,
          dateModified: new Date().toISOString(),
          tags: [...(doc.tags || []), successItem.category],
          notes: doc.notes || `Auto-organized: ${successItem.category} / ${successItem.year}`,
          category: successItem.category,
          year: successItem.year
        };
      }

      // Keep unchanged documents as-is
      return doc;
    });

    // Update client in storage
    const updatedClient = {
      ...client,
      documents: updatedDocuments
    };

    storage.updateClient(clientId, updatedClient);

    res.json({
      success: true,
      message: `Organized ${results.movedCount} files successfully`,
      results: {
        movedCount: results.movedCount,
        errorCount: results.errorCount,
        errors: results.errors
      }
    });

  } catch (error) {
    console.error('File organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to organize files',
      error: error.message
    });
  }
});

// Transaction Management Endpoints

// Get all transactions for a client
app.get('/api/transactions', authenticateToken, (req, res) => {
  try {
    const { clientId } = req.query;

    if (!clientId) {
      return res.status(400).json({ message: 'Client ID is required' });
    }

    // Verify client belongs to user
    const client = storage.getClientById(clientId);
    if (!client || client.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const transactions = storage.getTransactions(clientId);

    res.json({
      success: true,
      transactions
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ message: 'Failed to retrieve transactions' });
  }
});

// Create a new transaction
app.post('/api/transactions', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientId, amount, type, status, date, description, category, linkedFiles, notes } = req.body;

    // Validation
    if (!clientId || !amount || !type) {
      return res.status(400).json({ message: 'Client ID, amount, and type are required' });
    }

    // Verify client belongs to user
    const client = storage.getClientById(clientId);
    if (!client || client.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const transaction = {
      id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
      clientId,
      userId,
      amount: parseFloat(amount),
      type,
      status: status || 'pending',
      date: date || new Date().toISOString(),
      description: description || '',
      category: category || 'other',
      linkedFiles: linkedFiles || [],
      notes: notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    storage.addTransaction(transaction);

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      transaction
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ message: 'Failed to create transaction' });
  }
});

// Update a transaction
app.put('/api/transactions/:id', authenticateToken, (req, res) => {
  try {
    const transactionId = req.params.id;
    const transaction = storage.getTransactionById(transactionId);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Verify transaction belongs to user's client
    const client = storage.getClientById(transaction.clientId);
    if (!client || client.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { amount, type, status, date, description, category, linkedFiles, notes } = req.body;

    const updates = {
      amount: amount !== undefined ? parseFloat(amount) : transaction.amount,
      type: type || transaction.type,
      status: status || transaction.status,
      date: date || transaction.date,
      description: description !== undefined ? description : transaction.description,
      category: category || transaction.category,
      linkedFiles: linkedFiles !== undefined ? linkedFiles : transaction.linkedFiles,
      notes: notes !== undefined ? notes : transaction.notes
    };

    storage.updateTransaction(transactionId, updates);

    const updatedTransaction = storage.getTransactionById(transactionId);

    res.json({
      success: true,
      message: 'Transaction updated successfully',
      transaction: updatedTransaction
    });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ message: 'Failed to update transaction' });
  }
});

// Delete a transaction
app.delete('/api/transactions/:id', authenticateToken, (req, res) => {
  try {
    const transactionId = req.params.id;
    const transaction = storage.getTransactionById(transactionId);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Verify transaction belongs to user's client
    const client = storage.getClientById(transaction.clientId);
    if (!client || client.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    storage.deleteTransaction(transactionId);

    res.json({
      success: true,
      message: 'Transaction deleted successfully'
    });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ message: 'Failed to delete transaction' });
  }
});

// Rescan files and regenerate transactions for a client
app.post('/api/transactions/rescan', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientId } = req.body;

    if (!clientId) {
      return res.status(400).json({ success: false, message: 'Client ID is required' });
    }

    // Verify client belongs to user
    const client = storage.getClientById(clientId);
    if (!client || client.userId !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    console.log(`\n=== Rescanning transactions for client: ${client.name} ===`);

    // Delete all existing transactions for this client
    const existingTransactions = storage.getTransactionsByClient(clientId);
    console.log(`Deleting ${existingTransactions.length} existing transactions...`);
    existingTransactions.forEach(txn => {
      storage.deleteTransaction(txn.id);
    });

    // Re-extract transactions from documents
    const documents = client.documents || [];
    console.log(`Re-analyzing ${documents.length} documents...`);

    if (documents.length === 0) {
      return res.json({
        success: true,
        message: 'No documents to analyze',
        transactionsCreated: 0
      });
    }

    // Process each document to extract content
    const processedDocuments = [];
    for (const doc of documents) {
      try {
        // Re-process the file to get content
        const processed = await documentScanner.processFile({
          path: doc.path,
          name: doc.name,
          extension: doc.type
        });
        processedDocuments.push(processed);
      } catch (error) {
        console.error(`Error processing ${doc.name}:`, error.message);
      }
    }

    console.log(`Successfully processed ${processedDocuments.length} documents`);

    // Extract transactions from processed documents
    const newTransactions = documentScanner.extractTransactionInfo(processedDocuments);

    console.log(`Extracted ${newTransactions.length} transactions from documents`);

    // Add each transaction to storage
    newTransactions.forEach(txn => {
      const transaction = {
        id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
        clientId,
        userId,
        amount: txn.amount,
        type: txn.type,
        status: txn.status,
        date: txn.date || new Date().toISOString(),
        description: txn.description || '',
        category: txn.category || 'other',
        linkedFiles: txn.linkedFiles || [],
        notes: txn.notes || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      storage.addTransaction(transaction);
    });

    console.log(`Successfully created ${newTransactions.length} new transactions`);

    res.json({
      success: true,
      message: `Successfully rescanned and created ${newTransactions.length} transactions`,
      transactionsCreated: newTransactions.length,
      transactions: newTransactions
    });

  } catch (error) {
    console.error('Rescan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to rescan transactions',
      error: error.message
    });
  }
});

// Start server
const PORT = process.env.PORT || 5500;

const startServer = async () => {
  await initializeAdmin();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
  });
};

startServer();
