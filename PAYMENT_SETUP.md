# Payment Setup Guide

## PayPal Integration

This application uses PayPal Hosted Buttons connected to your Chase Business Bank Account for payment processing.

### Current Setup

- **PayPal Client ID**: `BAAJHICMP_DsGrL3_tHyZlvzbbx-6Ug9M9y2X_jb3lyx3_99jdnGQX-I285mgoo0dPR9Crp92Bu9pjlV4`
- **Connected to**: Chase Business Bank Account
- **Supported Payment Methods**: Credit/Debit Cards, Venmo, Bank Transfers

### Active Payment Buttons

| Plan | Price | Button ID | Status |
|------|-------|-----------|--------|
| Free Trial | $0 (7 days) | N/A | No payment required |
| Basic | $4.99/month | `9567Z9M2AGS8E` | ✅ Active |
| Small Business | $19.99/month | TBD | ⚠️ Needs setup |
| Professional | $49.99/month | `FM4XP8Y2X4KD2` | ✅ Active |

## How to Add a New PayPal Button

### Step 1: Create PayPal Hosted Button

1. Log in to your PayPal Business account
2. Go to **Merchant Services** → **PayPal Buttons**
3. Click **Create New Button**
4. Select **Subscription** button type
5. Fill in the details:
   - **Button name**: e.g., "ClientManager - Small Business Plan"
   - **Subscription name**: Plan name (e.g., "Small Business")
   - **Billing amount**: Plan price (e.g., $19.99)
   - **Billing cycle**: Monthly
   - **Currency**: USD
6. Click **Create Button**
7. Select **Use hosted button** option
8. Copy the **Hosted Button ID** (format: `XXXXXXXXXXXXX`)

### Step 2: Add Button to Application

1. Open `client/src/data/pricing.json`
2. Find the plan you want to add the button to
3. Add or update the `paypalButtonId` field:

```json
{
  "id": "small-business",
  "name": "Small Business",
  "price": 19.99,
  "paypalButtonId": "YOUR_BUTTON_ID_HERE"
}
```

### Step 3: Test the Integration

1. Save the file
2. Refresh your browser (the app should be running with `npm start`)
3. Navigate to the pricing section
4. Click the PayPal button for the plan
5. Complete a test transaction (use PayPal Sandbox for testing)

## How the System Works

### Automatic Button Rendering

The `LandingPage` component automatically checks each pricing plan:
- If `paypalButtonId` exists → Renders PayPal button
- If `paypalButtonId` is `null` → Renders regular CTA button

### PayPal Button Component

Location: `client/src/components/PayPalButton.js`

The component:
1. Loads when a plan has a valid `paypalButtonId`
2. Uses PayPal SDK to render the hosted button
3. Handles the subscription creation
4. Redirects to PayPal for payment processing

### Payment Flow

1. User clicks PayPal button on pricing card
2. User is redirected to PayPal checkout
3. User completes payment/subscription setup
4. PayPal processes payment to your Chase account
5. User is redirected back to your app (success/cancel page)

## Adding New Pricing Plans

When you add a new feature or pricing tier:

1. Update `client/src/data/pricing.json` with new plan
2. Create PayPal Hosted Button (follow Step 1 above)
3. Add the button ID to your pricing plan
4. The landing page will automatically display it

### Example:

```json
{
  "id": "enterprise",
  "name": "Enterprise",
  "price": 99.99,
  "duration": "month",
  "description": "For large organizations",
  "features": [
    "Unlimited everything",
    "White-label solution",
    "Dedicated support team"
  ],
  "highlighted": false,
  "cta": "Contact Sales",
  "paypalButtonId": "YOUR_ENTERPRISE_BUTTON_ID"
}
```

## Testing

### Test Mode (Sandbox)

1. Log in to PayPal Developer Dashboard
2. Create Sandbox accounts (buyer and seller)
3. Use Sandbox credentials for testing
4. Replace production Client ID with Sandbox Client ID in `client/public/index.html`

### Production Mode

Current setup is already in production mode with your Chase-connected PayPal account.

## Webhook Setup (Future)

For automatic subscription management, you'll need to set up webhooks:

1. PayPal Dashboard → **Webhooks**
2. Create webhook endpoint in your backend
3. Listen for events:
   - `BILLING.SUBSCRIPTION.CREATED`
   - `BILLING.SUBSCRIPTION.ACTIVATED`
   - `BILLING.SUBSCRIPTION.CANCELLED`
   - `PAYMENT.SALE.COMPLETED`

## Security Notes

- Never commit PayPal Client ID to public repositories
- Use environment variables for sensitive data in production
- Validate all payments on the backend
- Implement subscription verification before granting access

## Support

For PayPal integration issues:
- PayPal Developer Support: https://developer.paypal.com/support/
- PayPal Business Support: Contact through your PayPal Business account

For Chase Bank integration:
- Chase Business Banking Support
- Verify PayPal is authorized to receive funds in your Chase account settings
