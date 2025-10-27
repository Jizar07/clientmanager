# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
N/A

### Changed
N/A

### Deprecated
N/A

### Removed
N/A

### Fixed
N/A

### Security
N/A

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
