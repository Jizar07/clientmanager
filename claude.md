# Client Management System
# ABSOLUTE RULES - NEVER FUCKING BREAK THESE

## RULE #1: NEVER RUN TRY TO FUCKING KILL ANY PROCESSES, RUN, RESTART OR STOP THE SERVER.

## NO EXCEPTIONS TO THIS RULE

## Project Overview
A browser-based client management application with subscription model and advanced customization features.

## Core Requirements

### 1. Monthly Subscription Model
- Subscription-based access
- User billing and payment integration via Chase Business Bank Account
- Tier-based access control

#### Pricing Plans
- **7-Day Free Trial**: Full access to all features
- **Basic Plan**: $4.99/month
  - Core client management features
  - Single user access
  - Basic customization
- **Small Business Plan**: $19.99/month
  - Up to 5 employee accounts
  - Advanced customization
  - Priority support
  - Smart file organization
- **Professional Plan**: $49.99/month
  - Unlimited employees
  - Full admin panel
  - Advanced access control
  - Premium support
  - All features included

### 2. Full Customization
- Custom color schemes
- Logo upload and branding
- Customizable UI themes
- Per-client personalization options

### 3. Secured Login with 2FA
- Secure authentication system
- Two-factor authentication (2FA)
- Password encryption
- Session management
- Security best practices

### 4. Independent Database per User
- Database isolation for each user/organization
- Data privacy and security
- Scalable multi-tenant architecture
- Backup and recovery per database

### 5. Full Admin Panel
- Owner/admin dashboard
- Employee management system
- Access control per employee
- Client list permission management
- Role-based access control (RBAC)

### 6. Smart Client Creation from Files
- Upload folders with client data
- Automatic file scanning
- Intelligent client profile creation
- Automatic file organization
- File type detection and categorization
- Document management system

## Splash/Landing Page Requirements
- Hero section with app description
- Detailed features list (auto-updated when new features added)
- Pricing plans comparison table
- Call-to-action buttons (Start Free Trial, Sign Up)
- Payment integration for all plan types
- Responsive design for all devices

## Technology Stack
- **Frontend**: React (with React Router for navigation)
- **Backend**: Node.js with Express
- **Database**: PostgreSQL (schema-per-tenant for user isolation)
- **Payment Processing**: Chase Business Bank Account integration (via payment gateway)
- **Authentication**: JWT with 2FA (using libraries like Speakeasy/Authenticator)
- **File Storage**: Local/Cloud storage with metadata in PostgreSQL
- **Styling**: CSS3/Tailwind CSS (TBD)

## Architecture
TBD - To be designed

## Security Considerations
- Data encryption at rest and in transit
- GDPR/privacy compliance
- Secure file upload handling
- Database isolation
- Authentication and authorization
- Audit logging

## Current Implementation Progress

### ✅ Completed Features
- User authentication with JWT
- Client management (CRUD operations)
- Document scanning and client extraction
- Smart file organization system
- Transaction extraction and management
- File upload and management (50MB limit)
- Currency formatting with proper localization
- Advanced filtering and search
- Modal-based transaction details and editing
- Linked file display with click-to-open

### 🚧 In Progress
- Transaction rescan functionality (backend debugging needed)
- Two-factor authentication (2FA)
- Payment integration with Chase Business Bank
- Database isolation per user

### 📋 Planned Features
- Multi-tenant database architecture
- Full admin panel with RBAC
- Employee management system
- Subscription billing system
- Custom branding and themes
- Splash/landing page

## Recent Updates (2025-10-27)

### Transaction System Enhancements
- **Currency Formatting**: Implemented Intl.NumberFormat for proper display ($31,610.00)
- **Smart Categorization**: Enhanced logic to skip non-transaction documents
  - Filters out tax returns (1040, W-2, 1099)
  - Filters out legal documents (contracts, agreements)
  - Better detection of bank statements, receipts, and invoices
- **Detail Modals**: Complete transaction view with all metadata and linked files
- **Edit Functionality**: Full CRUD operations with pre-filled forms
- **Filtering**: By status (paid, pending, overdue), category, and text search
- **File Opening**: Enhanced error handling and logging for debugging

### File Management Improvements
- **Auto-Organization Fix**: Corrected bug where files disappeared after multiple runs
- **Payload Limit**: Increased to 50MB for large document uploads
- **File Processing**: Re-processing capability for content extraction

### Known Issues
- Transaction rescan endpoint returns 500 error (needs debugging)
- File opening feature needs server restart to test

## Future Enhancements
- Real-time notifications
- Automated backup system
- Advanced reporting and analytics
- Mobile responsive design improvements
- Bulk operations for transactions
- Export functionality (PDF, CSV, Excel)
