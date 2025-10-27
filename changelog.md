# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
N/A

### Changed
N/A

### Fixed
N/A

---

## [0.3.0] - 2025-10-27

### Added
- Smart document scanning system with frequency analysis
- Native Windows folder browser using VBScript (no console popup)
- Support for scanning PDF, Word, Excel, TXT, and ZIP files
- Intelligent data extraction: name, email, phone, address, city, state, ZIP, SSN, company
- Pattern filtering to exclude government/vendor emails and label text
- Format validation for SSN (XXX-XX-XXXX), phone (+1 (xxx) xxx-xxxx), and ZIP codes
- Frequency-based data selection (most common value wins)
- Confidence scores for extracted fields
- Console logging for extraction debugging
- Nodemon configuration for auto-restart during development
- VBScript folder browser that runs without PowerShell console window
- Temp file communication for VBScript result capture
- JWT-based authentication system
- User signup and login endpoints
- Client management CRUD operations (create, read, update, delete)
- JSON file storage for users and clients
- Protected API routes with authentication middleware
- Admin account auto-creation
- Multi-step onboarding flow for new users
- Onboarding progress auto-save

### Changed
- Replaced PowerShell folder dialog with VBScript implementation
- Updated documentScanner.js with complete frequency analysis rewrite
- Enhanced pattern matching to filter out labels (Business Representative, etc.)
- Improved SSN vs ZIP detection
- Phone number formatting standardized to +1 (xxx) xxx-xxxx
- Nodemon now watches entire server directory including .js, .json, .vbs, .ps1 files
- Updated ecosystem.config.js to use nodemon directly

### Fixed
- pdf-parse "not a function" error (reinstalled and used default export)
- Folder browser console window popup (switched from PowerShell to VBScript)
- Wrong data extraction (name showing as "Business Representative", etc.)
- Manual restart requirement (configured nodemon for auto-reload)
- ZIP codes being confused with street numbers
- SSN being confused with ZIP+4 codes

---

## [0.2.0] - 2025-10-27

### Added
- PayPal SDK integration for payment processing
- PayPalButton React component for reusable payment buttons
- PayPal Hosted Buttons for Basic Plan ($4.99/month)
- PayPal Hosted Buttons for Professional Plan ($49.99/month)
- Payment button IDs in pricing.json for easy management
- Automatic PayPal button rendering on pricing cards
- Support for credit/debit cards, Venmo, and other payment methods
- PayPal connected to Chase Business Bank Account

### Changed
- Updated pricing cards to conditionally show PayPal buttons or regular CTA buttons
- Enhanced pricing.json schema with paypalButtonId field
- Updated index.html with PayPal SDK script
- Improved CSS styling for PayPal button containers

---

## [0.1.0] - 2025-10-27

### Added
- React frontend setup with Create React App
- Node.js backend with Express server
- Landing page with hero section
- Features section with dynamic JSON data loading
- Pricing plans section (Free Trial, Basic, Small Business, Professional)
- Responsive design for all screen sizes
- features.json for centralized feature management
- pricing.json for centralized pricing data
- Technology stack documentation
- Project structure with client/server separation
- .gitignore for proper version control
- Chase Business Bank Account payment integration planning

### Changed
- Updated claude.md with detailed pricing tiers
- Updated devlog.md with technology decisions and progress

---

## [0.0.1] - 2025-10-27

### Added
- Initial project setup
- claude.md with project requirements
- devlog.md for development tracking
- changelog.md for version tracking
- Git repository initialization
