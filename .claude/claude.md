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
- `POST /api/documents/browse-folder` - Opens native folder browser
- `POST /api/documents/scan` - Scans folder/ZIP and extracts client data
- `POST /api/documents/create-client` - Creates client from scanned data
- `GET /api/clients` - Get all clients
- `POST /api/clients` - Create new client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client

### Dependencies
- adm-zip: ZIP file extraction
- pdf-parse: PDF text extraction
- mammoth: Word document parsing
- xlsx: Excel file parsing
- nodemon: Auto-restart on file changes

## Known Issues
- None currently

## Development Workflow
1. Make changes to files
2. Nodemon auto-restarts server (should work after final pm2 restart)
3. Changes reflected immediately
