const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

// Category keywords for smart classification
const CATEGORY_KEYWORDS = {
  tax: ['tax', 'w2', 'w-2', '1099', 'irs', 'tax return', 'taxable', 'deduction', 'filing'],
  legal: ['contract', 'agreement', 'court', 'summons', 'lawsuit', 'legal', 'attorney', 'lawyer', 'petition', 'motion', 'order', 'decree', 'affidavit'],
  financial: ['bank', 'statement', 'invoice', 'receipt', 'payment', 'transaction', 'credit', 'debit', 'balance', 'account', 'loan', 'mortgage'],
  insurance: ['insurance', 'policy', 'claim', 'coverage', 'premium', 'beneficiary', 'medical', 'health', 'auto insurance', 'life insurance'],
  personal: ['id', 'passport', 'birth certificate', 'social security', 'ssn', 'driver license', 'marriage certificate', 'diploma'],
  business: ['business', 'llc', 'incorporation', 'ein', 'business license', 'permit', 'registration'],
  other: [] // Default catch-all
};

// Detect category from filename and path
function detectCategory(filePath, fileName) {
  const searchText = (filePath + ' ' + fileName).toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (category === 'other') continue;

    for (const keyword of keywords) {
      if (searchText.includes(keyword)) {
        return category;
      }
    }
  }

  return 'other';
}

// Extract year from filename or path
function extractYear(filePath, fileName) {
  const searchText = fileName + ' ' + filePath;

  // Look for 4-digit year (2000-2099)
  const yearPattern = /\b(20[0-9]{2})\b/g;
  const matches = searchText.match(yearPattern);

  if (matches && matches.length > 0) {
    // Return the most recent year found
    const years = matches.map(y => parseInt(y)).sort((a, b) => b - a);
    return years[0].toString();
  }

  // Default to current year if no year found
  return new Date().getFullYear().toString();
}

// Analyze files and propose new organization structure
async function analyzeFiles(files, clientName) {
  const analysis = {
    totalFiles: files.length,
    categories: {},
    proposedChanges: [],
    newStructure: {}
  };

  for (const file of files) {
    const category = detectCategory(file.path, file.name);
    const year = extractYear(file.path, file.name);

    // Check if file is already in organized structure (Category/Year/file.ext)
    const pathParts = file.path.split(path.sep);
    const fileName = pathParts[pathParts.length - 1];
    const parentFolder = pathParts[pathParts.length - 2] || '';
    const grandparentFolder = pathParts[pathParts.length - 3] || '';

    // Skip if already organized (parent is year, grandparent is category)
    const isYearFolder = /^\d{4}$/.test(parentFolder);
    const categoryNames = ['Tax', 'Legal', 'Financial', 'Insurance', 'Personal', 'Business', 'Other'];
    const isCategoryFolder = categoryNames.some(cat => grandparentFolder.toLowerCase().includes(cat.toLowerCase()));

    if (isYearFolder && isCategoryFolder) {
      // Already organized, skip this file
      continue;
    }

    // Track category stats
    if (!analysis.categories[category]) {
      analysis.categories[category] = { count: 0, years: new Set() };
    }
    analysis.categories[category].count++;
    analysis.categories[category].years.add(year);

    // Propose new path
    const fileExt = path.extname(file.name);
    const baseName = path.basename(file.name, fileExt);

    // Clean up filename (remove dates, special chars)
    let cleanName = baseName.replace(/\d{4}-\d{2}-\d{2}/g, '').trim();
    cleanName = cleanName.replace(/[_-]+/g, ' ').trim();
    if (!cleanName) cleanName = baseName; // Fallback if name becomes empty

    const newFileName = `${cleanName}${fileExt}`;
    const newRelativePath = path.join(category.charAt(0).toUpperCase() + category.slice(1), year, newFileName);

    analysis.proposedChanges.push({
      originalPath: file.path,
      originalName: file.name,
      newRelativePath: newRelativePath,
      category: category,
      year: year,
      size: file.size || 0
    });
  }

  // Convert Sets to arrays for JSON serialization
  Object.keys(analysis.categories).forEach(cat => {
    analysis.categories[cat].years = Array.from(analysis.categories[cat].years).sort().reverse();
  });

  return analysis;
}

// Execute the file reorganization
async function executeOrganization(proposedChanges, clientFolderPath) {
  const results = {
    success: [],
    errors: [],
    movedCount: 0,
    errorCount: 0
  };

  for (const change of proposedChanges) {
    try {
      const oldPath = change.originalPath;
      const newPath = path.join(clientFolderPath, change.newRelativePath);

      // Check if source file exists
      if (!fsSync.existsSync(oldPath)) {
        results.errors.push({
          file: change.originalName,
          error: 'Source file not found'
        });
        results.errorCount++;
        continue;
      }

      // Create destination directory
      const newDir = path.dirname(newPath);
      if (!fsSync.existsSync(newDir)) {
        fsSync.mkdirSync(newDir, { recursive: true });
      }

      // Handle duplicate filenames
      let finalPath = newPath;
      let counter = 1;
      while (fsSync.existsSync(finalPath)) {
        const ext = path.extname(change.newRelativePath);
        const nameWithoutExt = path.basename(change.newRelativePath, ext);
        finalPath = path.join(path.dirname(newPath), `${nameWithoutExt} (${counter})${ext}`);
        counter++;
      }

      // Move the file
      await fs.rename(oldPath, finalPath);

      results.success.push({
        originalPath: oldPath,
        newPath: finalPath,
        category: change.category,
        year: change.year
      });
      results.movedCount++;

    } catch (error) {
      console.error(`Error moving file ${change.originalName}:`, error);
      results.errors.push({
        file: change.originalName,
        error: error.message
      });
      results.errorCount++;
    }
  }

  // Clean up empty directories after moving files
  try {
    await cleanupEmptyDirectories(clientFolderPath);
  } catch (error) {
    console.error('Error cleaning up directories:', error);
  }

  return results;
}

// Recursively remove empty directories
async function cleanupEmptyDirectories(dirPath) {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    // Recursively clean subdirectories first
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const fullPath = path.join(dirPath, entry.name);
        await cleanupEmptyDirectories(fullPath);
      }
    }

    // Check if directory is now empty
    const remainingEntries = await fs.readdir(dirPath);
    if (remainingEntries.length === 0) {
      // Don't delete the root client folder
      const parentDir = path.dirname(dirPath);
      if (parentDir && parentDir !== dirPath) {
        await fs.rmdir(dirPath);
      }
    }
  } catch (error) {
    // Ignore errors for directories we can't access
  }
}

module.exports = {
  analyzeFiles,
  executeOrganization,
  detectCategory,
  extractYear
};
