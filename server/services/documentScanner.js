const fs = require('fs').promises;
const path = require('path');
const AdmZip = require('adm-zip');
const PDFParser = require('pdf-parse');
const mammoth = require('mammoth');
const xlsx = require('xlsx');

// Scan a folder and extract all documents
async function scanFolder(folderPath) {
  try {
    // Check if path exists
    const stats = await fs.stat(folderPath);
    if (!stats.isDirectory() && !stats.isFile()) {
      throw new Error('Path must be a directory or file');
    }

    let files = [];

    // If it's a ZIP file, extract it first
    if (path.extname(folderPath).toLowerCase() === '.zip') {
      files = await extractZipFile(folderPath);
    } else {
      // Scan directory for all files
      files = await getAllFiles(folderPath);
    }

    return files;
  } catch (error) {
    console.error('Error scanning folder:', error);
    throw error;
  }
}

// Recursively get all files in a directory
async function getAllFiles(dirPath, fileList = []) {
  const files = await fs.readdir(dirPath);

  for (const file of files) {
    const filePath = path.join(dirPath, file);
    const stat = await fs.stat(filePath);

    if (stat.isDirectory()) {
      fileList = await getAllFiles(filePath, fileList);
    } else {
      fileList.push({
        path: filePath,
        name: file,
        size: stat.size,
        extension: path.extname(file).toLowerCase()
      });
    }
  }

  return fileList;
}

// Extract ZIP file and return list of files
async function extractZipFile(zipPath) {
  try {
    const zip = new AdmZip(zipPath);
    const zipEntries = zip.getEntries();
    const extractedFiles = [];

    for (const entry of zipEntries) {
      if (!entry.isDirectory) {
        extractedFiles.push({
          path: zipPath,
          name: entry.entryName,
          size: entry.header.size,
          extension: path.extname(entry.entryName).toLowerCase(),
          zipEntry: entry
        });
      }
    }

    return extractedFiles;
  } catch (error) {
    console.error('Error extracting ZIP:', error);
    throw error;
  }
}

// Extract text from PDF
async function extractTextFromPDF(filePath, zipEntry = null) {
  try {
    let dataBuffer;

    if (zipEntry) {
      // Extract from ZIP entry
      dataBuffer = zipEntry.getData();
    } else {
      // Read from file system
      dataBuffer = await fs.readFile(filePath);
    }

    const data = await PDFParser(dataBuffer);
    return data.text;
  } catch (error) {
    console.error('Error extracting PDF text:', error);
    return null;
  }
}

// Extract text from Word document
async function extractTextFromWord(filePath, zipEntry = null) {
  try {
    let dataBuffer;

    if (zipEntry) {
      dataBuffer = zipEntry.getData();
    } else {
      dataBuffer = await fs.readFile(filePath);
    }

    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    return result.value;
  } catch (error) {
    console.error('Error extracting Word text:', error);
    return null;
  }
}

// Extract data from Excel
async function extractDataFromExcel(filePath, zipEntry = null) {
  try {
    let dataBuffer;

    if (zipEntry) {
      dataBuffer = zipEntry.getData();
    } else {
      dataBuffer = await fs.readFile(filePath);
    }

    const workbook = xlsx.read(dataBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });

    return data;
  } catch (error) {
    console.error('Error extracting Excel data:', error);
    return null;
  }
}

// Process a single file and extract text/data
async function processFile(file) {
  const ext = file.extension;
  let content = null;

  try {
    if (ext === '.pdf') {
      content = await extractTextFromPDF(file.path, file.zipEntry);
    } else if (ext === '.docx' || ext === '.doc') {
      content = await extractTextFromWord(file.path, file.zipEntry);
    } else if (ext === '.xlsx' || ext === '.xls') {
      content = await extractDataFromExcel(file.path, file.zipEntry);
    } else if (ext === '.txt') {
      if (file.zipEntry) {
        content = file.zipEntry.getData().toString('utf8');
      } else {
        content = await fs.readFile(file.path, 'utf8');
      }
    }

    return {
      file: file.name,
      path: file.path,
      extension: ext,
      content: content,
      processed: content !== null
    };
  } catch (error) {
    console.error(`Error processing file ${file.name}:`, error);
    return {
      file: file.name,
      path: file.path,
      extension: ext,
      content: null,
      processed: false,
      error: error.message
    };
  }
}

// Extract client information from document content using frequency analysis
function extractClientInfo(documents) {
  // Frequency counters for all extracted data
  const frequencies = {
    emails: {},
    phones: {},
    names: {},
    addresses: {},
    cities: {},
    states: {},
    zips: {},
    ssns: {},
    companies: {}
  };

  // Regex patterns for common data
  const patterns = {
    email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    phone: /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g,
    // SSN: XXX-XX-XXXX (must have format with dashes or specific length)
    ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
    // ZIP: 5 digits or ZIP+4 (XXXXX-XXXX where second part is 4 digits)
    zip: /\b\d{5}(?:-\d{4})?\b/g,
    name: /\b([A-Z][a-z]{2,})\s+([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})?)\b/g,
    // Address patterns
    streetAddress: /\d+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Way|Court|Ct|Circle|Cir))\.?/gi,
    cityStateZip: /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*([A-Z]{2})\s*(\d{5}(?:-\d{4})?)/g,
    // Company patterns
    company: /(?:LLC|Inc|Corp|Corporation|Company|Co\.|Ltd|Limited|LLP|L\.L\.C\.|Incorporated)\b/gi
  };

  // Government/vendor domains to exclude
  const excludeDomains = [
    'irs.gov', 'treasury.gov', 'sarasotataxcollector.com',
    'taxcollector.com', 'gov.', 'state.', 'county.',
    'fedex.com', 'ups.com', 'usps.com'
  ];

  const totalDocs = documents.filter(d => d.content && typeof d.content === 'string').length;

  // Collect all occurrences from all documents
  for (const doc of documents) {
    if (!doc.content || typeof doc.content !== 'string') continue;

    const text = doc.content;

    // Extract all emails
    const emails = text.match(patterns.email) || [];
    for (const email of emails) {
      const cleanEmail = email.toLowerCase();
      // Skip government/vendor emails
      if (!excludeDomains.some(domain => cleanEmail.includes(domain))) {
        frequencies.emails[cleanEmail] = (frequencies.emails[cleanEmail] || 0) + 1;
      }
    }

    // Extract all phones
    const phones = text.match(patterns.phone) || [];
    for (const phone of phones) {
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length === 10 || cleanPhone.length === 11) {
        frequencies.phones[phone] = (frequencies.phones[phone] || 0) + 1;
      }
    }

    // Extract all names
    const names = text.match(patterns.name) || [];
    for (const name of names) {
      const trimmedName = name.trim();
      // Filter out common words and labels that aren't actual names
      const excludeWords = /Form|Page|Date|Statement|Account|Number|Total|Amount|Balance|Business|Representative|Customer|Client|Manager|Director|Officer|President|Secretary|Treasurer|Member|Owner|Partner|Agent|Attorney|Accountant|Preparer|Contact|Person|Individual|Employee|Employer/i;
      if (trimmedName.length > 5 && !trimmedName.match(excludeWords)) {
        frequencies.names[trimmedName] = (frequencies.names[trimmedName] || 0) + 1;
      }
    }

    // Extract all SSNs (must be XXX-XX-XXXX format)
    const ssns = text.match(patterns.ssn) || [];
    for (const ssn of ssns) {
      // Verify it's actually SSN format (3-2-4 pattern)
      if (ssn.match(/^\d{3}-\d{2}-\d{4}$/)) {
        frequencies.ssns[ssn] = (frequencies.ssns[ssn] || 0) + 1;
      }
    }

    // Extract all ZIPs (5 digits or ZIP+4)
    const zips = text.match(patterns.zip) || [];
    for (const zip of zips) {
      // Exclude if it looks like an address number (less than 5 digits without dash)
      if (zip.length === 5 || zip.match(/^\d{5}-\d{4}$/)) {
        // Exclude ZIP+4 that look like SSN (XXXXX-XXXX where last part is 4 digits)
        if (!zip.match(/^\d{5}-\d{2}\d{2}$/)) { // Not SSN-like
          frequencies.zips[zip] = (frequencies.zips[zip] || 0) + 1;
        }
      }
    }

    // Extract street addresses
    const addresses = text.match(patterns.streetAddress) || [];
    for (const address of addresses) {
      const cleanAddress = address.trim();
      frequencies.addresses[cleanAddress] = (frequencies.addresses[cleanAddress] || 0) + 1;
    }

    // Extract city/state/zip combinations
    let cityStateMatch;
    const cityStateRegex = new RegExp(patterns.cityStateZip);
    while ((cityStateMatch = cityStateRegex.exec(text)) !== null) {
      const city = cityStateMatch[1].trim();
      const state = cityStateMatch[2].trim();
      frequencies.cities[city] = (frequencies.cities[city] || 0) + 1;
      frequencies.states[state] = (frequencies.states[state] || 0) + 1;
    }

    // Extract company names (look for LLC, Inc, Corp, etc.)
    const companyMatches = [];
    let match;
    const companyRegex = /([A-Z][A-Za-z0-9\s&',.-]{3,50}?)\s+(LLC|Inc|Corp|Corporation|Company|Co\.|Ltd|Limited|LLP|L\.L\.C\.|Incorporated)/gi;
    while ((match = companyRegex.exec(text)) !== null) {
      const companyName = (match[1] + ' ' + match[2]).trim();
      if (companyName.length > 5) {
        frequencies.companies[companyName] = (frequencies.companies[companyName] || 0) + 1;
      }
    }
  }

  // Helper function to get most frequent value
  const getMostFrequent = (frequencyMap) => {
    if (Object.keys(frequencyMap).length === 0) return null;

    const sorted = Object.entries(frequencyMap)
      .sort(([, a], [, b]) => b - a);

    if (sorted.length === 0) return null;

    const [value, count] = sorted[0];
    const confidence = totalDocs > 0 ? Math.round((count / totalDocs) * 100) : 0;

    return { value, count, confidence };
  };

  // Helper function to format phone number as +1 (xxx) xxx-xxxx
  const formatPhone = (phone) => {
    if (!phone) return null;
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `+1 (${cleaned.substr(0, 3)}) ${cleaned.substr(3, 3)}-${cleaned.substr(6, 4)}`;
    } else if (cleaned.length === 11 && cleaned[0] === '1') {
      return `+1 (${cleaned.substr(1, 3)}) ${cleaned.substr(4, 3)}-${cleaned.substr(7, 4)}`;
    }
    return phone;
  };

  // Get most frequent values for each field
  const mostFrequentEmail = getMostFrequent(frequencies.emails);
  const mostFrequentPhone = getMostFrequent(frequencies.phones);
  const mostFrequentName = getMostFrequent(frequencies.names);
  const mostFrequentSSN = getMostFrequent(frequencies.ssns);
  const mostFrequentZip = getMostFrequent(frequencies.zips);
  const mostFrequentAddress = getMostFrequent(frequencies.addresses);
  const mostFrequentCity = getMostFrequent(frequencies.cities);
  const mostFrequentState = getMostFrequent(frequencies.states);
  const mostFrequentCompany = getMostFrequent(frequencies.companies);

  // Build client data with most frequent values
  const clientData = {
    name: mostFrequentName?.value || null,
    email: mostFrequentEmail?.value || null,
    phone: formatPhone(mostFrequentPhone?.value) || null,
    address: mostFrequentAddress?.value || null,
    city: mostFrequentCity?.value || null,
    state: mostFrequentState?.value || null,
    zip: mostFrequentZip?.value || null,
    ssn: mostFrequentSSN?.value || null,
    company: mostFrequentCompany?.value || null,
    income: null,
    documents: documents.filter(d => d.processed).map(d => ({
      name: d.file,
      path: d.path,
      type: d.extension
    })),
    // Include confidence scores for debugging
    confidence: {
      name: mostFrequentName?.confidence || 0,
      email: mostFrequentEmail?.confidence || 0,
      phone: mostFrequentPhone?.confidence || 0,
      address: mostFrequentAddress?.confidence || 0,
      city: mostFrequentCity?.confidence || 0,
      state: mostFrequentState?.confidence || 0,
      zip: mostFrequentZip?.confidence || 0,
      ssn: mostFrequentSSN?.confidence || 0,
      company: mostFrequentCompany?.confidence || 0
    }
  };

  // Log frequency analysis for debugging
  console.log('\n=== Frequency Analysis ===');
  console.log(`Emails found: ${Object.keys(frequencies.emails).length}`);
  if (mostFrequentEmail) console.log(`  Top email: ${mostFrequentEmail.value} (${mostFrequentEmail.count}/${totalDocs} docs = ${mostFrequentEmail.confidence}%)`);

  console.log(`Phones found: ${Object.keys(frequencies.phones).length}`);
  if (mostFrequentPhone) console.log(`  Top phone: ${mostFrequentPhone.value} (${mostFrequentPhone.count}/${totalDocs} docs = ${mostFrequentPhone.confidence}%)`);

  console.log(`Names found: ${Object.keys(frequencies.names).length}`);
  if (mostFrequentName) console.log(`  Top name: ${mostFrequentName.value} (${mostFrequentName.count}/${totalDocs} docs = ${mostFrequentName.confidence}%)`);

  console.log(`Addresses found: ${Object.keys(frequencies.addresses).length}`);
  if (mostFrequentAddress) console.log(`  Top address: ${mostFrequentAddress.value} (${mostFrequentAddress.count}/${totalDocs} docs = ${mostFrequentAddress.confidence}%)`);

  console.log(`Companies found: ${Object.keys(frequencies.companies).length}`);
  if (mostFrequentCompany) console.log(`  Top company: ${mostFrequentCompany.value} (${mostFrequentCompany.count}/${totalDocs} docs = ${mostFrequentCompany.confidence}%)`);
  console.log('=========================\n');

  return clientData;
}

// Extract transaction information from documents
function extractTransactionInfo(documents) {
  const transactions = [];

  // Regex patterns for transaction data
  const patterns = {
    // Dollar amounts: $XXX.XX, $X,XXX.XX, $XX,XXX.XX
    amount: /\$\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g,
    // Date patterns: MM/DD/YYYY, MM-DD-YYYY, Month DD, YYYY, etc.
    date: /\b(?:0?[1-9]|1[0-2])[\/\-](?:0?[1-9]|[12]\d|3[01])[\/\-]\d{4}\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b/gi,
    // Invoice/receipt indicators
    invoice: /(?:Invoice|Bill|Receipt|Statement|Payment)\s*(?:#|No\.|Number)?:?\s*([A-Z0-9-]+)/gi,
    // Payment terms
    paymentTerms: /(?:Net\s*\d+|Due\s*(?:Date|On|By)?:?\s*([^\n]+)|Payment\s*Due:?\s*([^\n]+))/gi,
    // Transaction type indicators
    paid: /\b(?:paid|payment|received|credited)\b/gi,
    due: /\b(?:due|owed|balance|outstanding|unpaid)\b/gi,
    invoice_keyword: /\b(?:invoice|bill)\b/gi,
    receipt_keyword: /\b(?:receipt|payment)\b/gi
  };

  for (const doc of documents) {
    if (!doc.content || typeof doc.content !== 'string') continue;

    const text = doc.content;
    const fileName = doc.file.toLowerCase();

    // Extract all dollar amounts
    const amounts = [];
    let amountMatch;
    const amountRegex = new RegExp(patterns.amount);
    while ((amountMatch = amountRegex.exec(text)) !== null) {
      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      if (amount > 0) {
        amounts.push(amount);
      }
    }

    // Extract dates
    const dates = [];
    let dateMatch;
    const dateRegex = new RegExp(patterns.date);
    while ((dateMatch = dateRegex.exec(text)) !== null) {
      dates.push(dateMatch[0]);
    }

    // Extract invoice/receipt numbers
    const invoiceNumbers = [];
    let invoiceMatch;
    const invoiceRegex = new RegExp(patterns.invoice);
    while ((invoiceMatch = invoiceRegex.exec(text)) !== null) {
      if (invoiceMatch[1]) {
        invoiceNumbers.push(invoiceMatch[1]);
      }
    }

    // Smarter categorization based on document type
    let transactionType = 'other';
    let status = 'pending';
    let category = 'other';

    const textLower = text.toLowerCase();
    const fileNameLower = fileName.toLowerCase();

    // Check for tax returns and tax documents - SKIP THESE
    const isTaxReturn = fileNameLower.includes('tax return') ||
                        fileNameLower.includes('1040') ||
                        fileNameLower.includes('form 1040') ||
                        textLower.includes('u.s. individual income tax return') ||
                        textLower.includes('form 1040');

    const isTaxDocument = fileNameLower.includes('w-2') ||
                          fileNameLower.includes('w2') ||
                          fileNameLower.includes('1099') ||
                          fileNameLower.includes('tax');

    // Skip tax returns and tax documents - they're not transactions
    if (isTaxReturn || isTaxDocument) {
      continue; // Skip this document entirely
    }

    // Check for loan agreements and contracts - these are legal documents, not transactions
    const isLegalDoc = fileNameLower.includes('agreement') ||
                       fileNameLower.includes('contract') ||
                       textLower.includes('loan agreement') ||
                       textLower.includes('personal guarantee');

    if (isLegalDoc) {
      continue; // Skip legal documents
    }

    // Now check for actual transactions
    const hasPaidKeyword = (text.match(patterns.paid) || []).length > 0;
    const hasDueKeyword = (text.match(patterns.due) || []).length > 0;
    const hasInvoiceKeyword = (text.match(patterns.invoice_keyword) || []).length > 0 || fileNameLower.includes('invoice') || fileNameLower.includes('bill');
    const hasReceiptKeyword = (text.match(patterns.receipt_keyword) || []).length > 0 || fileNameLower.includes('receipt');

    // Check for bank statements
    const isBankStatement = fileNameLower.includes('statement') ||
                            fileNameLower.includes('estmt') ||
                            textLower.includes('bank statement') ||
                            textLower.includes('account statement');

    if (isBankStatement) {
      transactionType = 'payment';
      status = 'paid';
      category = 'payment';
    } else if (hasReceiptKeyword || (hasPaidKeyword && !hasDueKeyword)) {
      transactionType = 'payment';
      status = 'paid';
      category = 'payment';
    } else if (hasInvoiceKeyword && hasDueKeyword) {
      transactionType = 'invoice';
      status = 'pending';
      category = 'invoice';
    } else if (hasInvoiceKeyword) {
      // Invoice but not necessarily pending
      transactionType = 'payment';
      status = hasPaidKeyword ? 'paid' : 'pending';
      category = 'payment';
    } else {
      // Generic payment
      transactionType = 'payment';
      status = 'paid';
      category = 'payment';
    }

    // Create transaction for each significant amount found
    if (amounts.length > 0) {
      // Use the largest amount as the primary transaction amount
      const maxAmount = Math.max(...amounts);

      // Use first date found or extract from filename
      let transactionDate = null;
      if (dates.length > 0) {
        transactionDate = dates[0];
      } else {
        // Try to extract date from filename (common patterns: YYYY-MM-DD, YYYYMMDD, etc.)
        const fileNameDateMatch = fileName.match(/(\d{4})[_-]?(\d{2})[_-]?(\d{2})/);
        if (fileNameDateMatch) {
          transactionDate = `${fileNameDateMatch[2]}/${fileNameDateMatch[3]}/${fileNameDateMatch[1]}`;
        }
      }

      transactions.push({
        amount: maxAmount,
        type: transactionType,
        status: status,
        date: transactionDate,
        description: invoiceNumbers.length > 0 ? `${transactionType === 'invoice' ? 'Invoice' : 'Payment'} ${invoiceNumbers[0]}` : `${transactionType === 'invoice' ? 'Invoice' : 'Payment'} from ${doc.file}`,
        linkedFiles: [{
          name: doc.file,
          path: doc.path,
          type: doc.extension
        }],
        category: category,
        notes: `Extracted from ${doc.file}`,
        // Keep raw data for user review
        rawData: {
          allAmounts: amounts,
          allDates: dates,
          invoiceNumbers: invoiceNumbers,
          fileName: doc.file
        }
      });
    }
  }

  // Log extraction results
  console.log('\n=== Transaction Extraction ===');
  console.log(`Transactions found: ${transactions.length}`);
  transactions.forEach((t, idx) => {
    console.log(`  ${idx + 1}. ${t.type} - $${t.amount} (${t.status}) - ${t.description}`);
  });
  console.log('==============================\n');

  return transactions;
}

module.exports = {
  scanFolder,
  processFile,
  extractClientInfo,
  extractTransactionInfo,
  getAllFiles
};
