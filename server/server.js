const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const storage = require('./data/storage');
const documentScanner = require('./services/documentScanner');
const folderDialog = require('./services/folderDialog');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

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

    res.json({
      success: true,
      filesFound: files.length,
      filesProcessed: processedDocuments.filter(d => d.processed).length,
      clientInfo,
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
    const { clientData, folderPath } = req.body;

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

    res.status(201).json({
      success: true,
      message: 'Client created from scanned documents',
      client
    });
  } catch (error) {
    console.error('Create client from documents error:', error);
    res.status(500).json({ message: 'Failed to create client' });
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
