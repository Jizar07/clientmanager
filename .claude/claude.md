# ABSOLUTE RULES - NEVER FUCKING BREAK THESE

## RULE #1: NEVER RUN TRY TO FUCKING KILL ANY PROCESSES, RUN, RESTART OR STOP THE SERVER.
- NEVER run pm2 commands (start, stop, restart, reload, delete)
- ALWAYS tell the user what command they need to run

## NO EXCEPTIONS TO THIS RULE

---

# ClientManager Project

## Current Implementation Status

### Document Scanning System ✅
- **Smart Frequency Analysis**: Scans all documents and extracts client data by counting occurrences across files
- **Supported File Types**: PDF, Word (.docx/.doc), Excel (.xlsx/.xls), TXT, ZIP files
- **Data Extraction**: Name, email, phone, address, city, state, ZIP, SSN, company
- **Filtering**: Excludes government/vendor emails (irs.gov, taxcollector.com, etc.)
- **Pattern Detection**:
  - SSN: XXX-XX-XXXX format
  - Phone: +1 (xxx) xxx-xxxx format
  - ZIP codes: 5 digits or ZIP+4
  - Filters out labels like "Business Representative", "Customer", etc.

### Folder Browser ✅
- **Native Windows Dialog**: Uses VBScript with wscript.exe
- **No Console Window**: Runs in GUI mode without PowerShell console popup
- **Temp File Communication**: Writes selected path to temp file for Node.js to read

### Auto-Restart with Nodemon ✅
- **Nodemon Configured**: Watches entire server directory
- **File Types**: .js, .json, .vbs, .ps1
- **Auto-reload**: Changes should auto-reload without manual pm2 restart

### Transaction Management System ✅
- **Smart Transaction Extraction**: Automatically extracts transactions from documents
- **Currency Formatting**: Proper formatting with commas and decimals ($31,610.00)
- **Filtering & Search**: Filter by status, category, and search descriptions
- **Detail View Modal**: Complete transaction details with linked files
- **Edit Functionality**: Full CRUD operations for transactions
- **File Opening**: Click-to-open linked documents
- **Smart Categorization**: Intelligently categorizes transactions as payments, invoices, expenses, refunds
  - Skips tax returns (1040, W-2, 1099)
  - Skips legal documents (contracts, agreements)
  - Detects bank statements
  - Identifies receipts vs invoices

### File Management System ✅
- **Three View Modes**: Table, Grid, Tree hierarchy
- **File Upload**: Multi-file upload with drag-and-drop
- **Auto-Organization**: Smart categorization by year and type
- **File Operations**: Open, download, delete files
- **Categories**: Tax, Legal, Financial, Insurance, Personal, Business, Other

## File Structure

### Server
- `server/server.js` - Main Express server with all API endpoints
- `server/services/documentScanner.js` - Document scanning and data extraction
- `server/services/folderDialog.js` - Native folder browser dialog
- `server/services/folderBrowser.vbs` - VBScript for folder selection
- `server/services/folderBrowser.ps1` - PowerShell backup (not used)
- `server/data/storage.js` - JSON file storage for users and clients
- `server/nodemon.json` - Nodemon configuration

### API Endpoints

**Documents & Files**
- `POST /api/documents/browse-folder` - Opens native folder browser
- `POST /api/documents/scan` - Scans folder/ZIP and extracts client data
- `POST /api/documents/create-client` - Creates client from scanned data
- `POST /api/files/open` - Opens file with default application
- `POST /api/files/upload` - Upload files to client folder (max 50MB)
- `POST /api/files/analyze-organization` - Analyze files for auto-organization
- `POST /api/files/organize` - Execute auto-organization

**Clients**
- `GET /api/clients` - Get all clients
- `POST /api/clients` - Create new client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client

**Transactions**
- `GET /api/transactions?clientId=:id` - Get all transactions for client
- `POST /api/transactions` - Create new transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `POST /api/transactions/rescan` - Re-analyze files and regenerate transactions (⚠️ IN PROGRESS)

### Dependencies
- adm-zip: ZIP file extraction
- pdf-parse: PDF text extraction
- mammoth: Word document parsing
- xlsx: Excel file parsing
- nodemon: Auto-restart on file changes

## Known Issues & Work In Progress

### ⚠️ Transaction Rescan Feature (IN PROGRESS)
- **Issue**: `/api/transactions/rescan` endpoint returning 500 error
- **Status**: Endpoint created, needs debugging
- **What Works**:
  - Deletes existing transactions
  - Re-processes files to extract content
  - Uses improved categorization logic
- **What Doesn't Work**:
  - Getting 500 Internal Server Error when called
  - Need to debug document processing flow
- **Next Steps**:
  - Debug why processFile() is failing during rescan
  - Add better error logging to identify issue
  - Test with server restart

### ✅ Completed Today
- Added proper currency formatting with Intl.NumberFormat
- Enhanced transaction categorization to skip tax returns and legal docs
- Added rescan button UI (backend needs fixing)
- Improved file opening with better error handling
- Fixed auto-organization to preserve all documents

## Development Workflow
1. Make changes to files
2. Nodemon auto-restarts server (should work after final pm2 restart)
3. Changes reflected immediately
