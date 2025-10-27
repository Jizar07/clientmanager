# ClientManager - Smart Client Management System

A browser-based client management application with subscription model, AI-powered organization, and advanced customization features.

## Features

- **Smart Client Creation**: Upload folders and let AI automatically organize and create client profiles
- **Secured Login with 2FA**: Bank-level security with two-factor authentication
- **Full Customization**: Custom color schemes, logos, and branding
- **Independent Databases**: Isolated database per user for maximum security
- **Admin Panel**: Comprehensive dashboard for employee and access management
- **Role-Based Access Control**: Granular permissions for team members

## Pricing Plans

- **7-Day Free Trial**: Full access to all features
- **Basic Plan**: $4.99/month - Perfect for individuals
- **Small Business Plan**: $19.99/month - Up to 5 employees
- **Professional Plan**: $49.99/month - Unlimited employees with premium features

## Technology Stack

- **Frontend**: React
- **Backend**: Node.js + Express
- **Database**: PostgreSQL (schema-per-tenant)
- **Authentication**: JWT with 2FA
- **Payment**: Chase Business Bank Account integration

## Project Structure

```
ClientManager/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   │   ├── LandingPage.js
│   │   │   └── LandingPage.css
│   │   ├── data/          # JSON data files
│   │   │   ├── features.json      # Feature list (auto-loaded)
│   │   │   └── pricing.json       # Pricing plans (auto-loaded)
│   │   └── App.js
│   └── package.json
├── server/                # Node.js backend
│   └── package.json
├── claude.md             # Project requirements
├── devlog.md            # Development log
└── changelog.md         # Version history
```

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- PostgreSQL (for production)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd ClientManager
```

2. Install frontend dependencies:
```bash
cd client
npm install
```

3. Install backend dependencies:
```bash
cd ../server
npm install
```

### Running the Application

#### Frontend (React)
```bash
cd client
npm start
```
The app will open at [http://localhost:3000](http://localhost:3000)

#### Backend (Node.js)
```bash
cd server
npm start
```
The server will run on [http://localhost:5000](http://localhost:5000)

## Adding New Features

When you add a new feature to the application, update the `client/src/data/features.json` file. The landing page will automatically display the new feature.

### Example:
```json
{
  "id": 7,
  "title": "Your New Feature",
  "description": "Description of what this feature does",
  "icon": "icon-name"
}
```

## Payment Integration

The application uses **PayPal Hosted Buttons** connected to your Chase Business Bank Account for seamless payment processing.

### Current Status
- ✅ PayPal SDK integrated
- ✅ Basic Plan ($4.99/month) - Active
- ✅ Professional Plan ($49.99/month) - Active
- ⚠️ Small Business Plan ($19.99/month) - Needs PayPal button setup
- ✅ Free Trial (7 days) - No payment required

### Supported Payment Methods:
- Credit/Debit Cards (Visa, MasterCard, Amex, Discover)
- PayPal Balance
- Venmo
- Bank Transfers

### Adding Payment Buttons

See [PAYMENT_SETUP.md](PAYMENT_SETUP.md) for detailed instructions on:
- Creating new PayPal subscription buttons
- Adding button IDs to pricing plans
- Testing payment integration
- Webhook setup for subscription management

## Security

- All passwords are encrypted using bcrypt
- JWT tokens for secure session management
- Two-factor authentication (2FA) for all accounts
- Database isolation per user/organization
- HTTPS enforcement in production
- Regular security audits

## Development Roadmap

- [x] Landing page with pricing
- [x] Features section (auto-updating)
- [ ] Payment gateway integration
- [ ] User authentication with 2FA
- [ ] Database schema implementation
- [ ] User dashboard
- [ ] Admin panel
- [ ] File upload and processing system
- [ ] Client management interface
- [ ] Employee management
- [ ] Access control system

## Contributing

Please read the development log (`devlog.md`) for development progress and `changelog.md` for version history.

## License

Copyright © 2025 ClientManager. All rights reserved.

## Support

For support inquiries, please contact us through the application or visit our help center.
