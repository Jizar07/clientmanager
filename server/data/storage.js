const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'json');
const DATA_FILE = path.join(DATA_DIR, 'data.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  const initialData = {
    users: [],
    onboardingProgress: {},
    clients: []
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

// Read data from file
function readData() {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading data file:', error);
    return { users: [], onboardingProgress: {} };
  }
}

// Write data to file
function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing data file:', error);
    return false;
  }
}

// Get all users
function getUsers() {
  const data = readData();
  return data.users || [];
}

// Get user by ID
function getUserById(id) {
  const users = getUsers();
  return users.find(u => u.id === id);
}

// Get user by email
function getUserByEmail(email) {
  const users = getUsers();
  return users.find(u => u.email === email);
}

// Add new user
function addUser(user) {
  const data = readData();
  data.users.push(user);
  return writeData(data);
}

// Update user
function updateUser(id, updates) {
  const data = readData();
  const userIndex = data.users.findIndex(u => u.id === id);

  if (userIndex === -1) return false;

  data.users[userIndex] = {
    ...data.users[userIndex],
    ...updates
  };

  return writeData(data);
}

// Delete user
function deleteUser(id) {
  const data = readData();
  data.users = data.users.filter(u => u.id !== id);
  return writeData(data);
}

// Onboarding progress
function getOnboardingProgress(userId) {
  const data = readData();
  return data.onboardingProgress[userId] || null;
}

function saveOnboardingProgress(userId, progress) {
  const data = readData();
  data.onboardingProgress[userId] = progress;
  return writeData(data);
}

function deleteOnboardingProgress(userId) {
  const data = readData();
  delete data.onboardingProgress[userId];
  return writeData(data);
}

// Client management functions
function getClients(userId) {
  const data = readData();
  if (!data.clients) data.clients = [];
  return data.clients.filter(c => c.userId === userId);
}

function getClientById(clientId) {
  const data = readData();
  if (!data.clients) return null;
  return data.clients.find(c => c.id === clientId);
}

function addClient(client) {
  const data = readData();
  if (!data.clients) data.clients = [];
  data.clients.push(client);
  return writeData(data);
}

function updateClient(clientId, updates) {
  const data = readData();
  if (!data.clients) return false;

  const clientIndex = data.clients.findIndex(c => c.id === clientId);
  if (clientIndex === -1) return false;

  data.clients[clientIndex] = {
    ...data.clients[clientIndex],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  return writeData(data);
}

function deleteClient(clientId) {
  const data = readData();
  if (!data.clients) return false;

  data.clients = data.clients.filter(c => c.id !== clientId);
  return writeData(data);
}

module.exports = {
  readData,
  writeData,
  getUsers,
  getUserById,
  getUserByEmail,
  addUser,
  updateUser,
  deleteUser,
  getOnboardingProgress,
  saveOnboardingProgress,
  deleteOnboardingProgress,
  getClients,
  getClientById,
  addClient,
  updateClient,
  deleteClient
};
