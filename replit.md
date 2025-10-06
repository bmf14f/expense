# Expense Tracker Mobile Application

## Overview

This is a React Native expense tracking application built with Expo and TypeScript. The app allows users to manage personal expenses, view spending insights, and connect bank accounts through **production Plaid API integration**. It features a tab-based navigation system with Dashboard, Expenses, Insights, and Settings screens, supporting both light and dark themes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React Native with Expo SDK 54
- Uses Expo Router for file-based navigation with typed routes
- Tab-based navigation structure under `app/(tabs)/` directory
- Supports web, iOS, and Android platforms through Expo's universal platform support

**UI/Theme System**:
- Custom theme system with light and dark mode support via `ThemeContext`
- Theme definitions in `constants/Theme.ts` with HSL color values
- Device color scheme detection with manual theme toggle capability
- Themed components wrapper (`components/Themed.tsx`) for consistent styling

**State Management**:
- React Context API for theme management
- Local component state with React hooks (useState, useEffect)
- AsyncStorage for persistent data storage

**Component Architecture**:
- Modular modal components for user interactions (AddExpenseModal, PlaidLinkModal, AccountTypeSelectionModal)
- Reusable themed components (Text, View) that automatically adapt to current theme
- Icon system using FontAwesome and Expo vector icons
- Hybrid Plaid Link implementation for cross-platform support

**Navigation Structure**:
- File-based routing with Expo Router
- Main tab screens: Dashboard (`index.tsx`), Expenses, Insights, Settings
- Modal routes for overlays and dialogs
- Deep linking support with custom scheme "expensetracker"

### Data Layer

**Data Storage Strategy**:
- Currently using mock data (`constants/mockData.ts`) for development
- Prepared for database integration (likely AsyncStorage or future backend)
- Data models: User, Expenses, Categories, Bank Accounts, Pending Transactions

**Data Models**:
- User: Profile information, monthly income target
- Expenses: Amount, description, category, date, Plaid integration flag, budget exclusion flag
- Categories: Name, color (HSL), default/custom flag
- Bank Accounts: Account details for Plaid-connected institutions

### Backend Architecture

**Combined Server Setup** (Port 5000)
- **Reason**: Only port 5000 is externally accessible in Replit environment (all other ports are firewalled)
- **Implementation**: Express server (`server/combined-server.js`) that:
  1. Serves Plaid API endpoints on `/api/*`
  2. Proxies all other requests to Expo Metro bundler (port 8081)
  3. Uses `http-proxy-middleware` for seamless proxying

**Server Components**:
1. **Plaid API Endpoints**:
   - `POST /api/create_link_token` - Creates Plaid Link token for account selection
   - `POST /api/exchange_public_token` - Exchanges public token for access token (stored server-side)
   - `POST /api/get_account_data` - Fetches account data using stored access token

2. **Expo Metro Proxy**:
   - All non-API requests forwarded to `http://localhost:8081`
   - WebSocket support enabled for hot reloading
   - CORS configured for cross-origin requests

**Security Architecture**:
- Access tokens stored server-side only (in-memory Map for development)
- Client receives opaque `itemId` identifier instead of access token
- All account data fetching done server-side using stored tokens
- Plaid credentials managed via environment secrets

### External Dependencies

**Third-Party Services**:

1. **Plaid Integration** (Production)
   - **Implementation**: Hybrid approach for cross-platform compatibility
     - **Web**: Uses `react-plaid-link` hook (usePlaidLink)
     - **Mobile (iOS/Android)**: Uses `react-native-webview` with embedded Plaid Link HTML
   - **Account Types Supported**:
     - Bank Account: Auth + Transactions products → balances + transactions
     - Credit Card: Auth + Transactions products → balances + transactions  
     - Investment Account: Investments product → holdings + securities + balances
     - Loan Account: Liabilities product → liabilities + balances
   - **Flow**:
     1. User selects account type in AccountTypeSelectionModal
     2. Backend creates link token with appropriate Plaid products
     3. PlaidLinkModal opens (web hook or WebView on mobile)
     4. User connects account, returns public token
     5. Backend exchanges public token for access token (stored server-side)
     6. Backend fetches account data using access token
     7. Client receives formatted data with itemId (not access token)
   - **Environment Variables**:
     - `PLAID_CLIENT_ID`: Plaid client identifier
     - `PLAID_SECRET`: Plaid API secret
     - `PLAID_ENV`: Environment (sandbox/development/production)

2. **X.AI Integration**
   - AI-powered spending insights generation (`utils/aiInsights.ts`)
   - Uses X.AI API endpoint (https://api.x.ai/v1)
   - Requires `XAI_API_KEY` environment variable
   - Fallback to mock insights when API key not configured
   - Analyzes spending patterns and provides personalized financial recommendations

**Key Libraries**:

- **Expo Router**: File-based navigation and routing system
- **React Navigation**: Native navigation primitives
- **React Native Chart Kit**: Data visualization (pie charts, bar charts)
- **React Native SVG**: SVG rendering for charts
- **React Native WebView**: WebView component for mobile Plaid Link
- **React Plaid Link**: Web-based Plaid Link integration
- **React Native Gesture Handler & Reanimated**: Touch interactions and animations
- **AsyncStorage**: Local data persistence
- **Radix UI**: Dialog/modal primitives (for web compatibility)
- **Plaid Node SDK**: Server-side Plaid API integration
- **http-proxy-middleware**: Proxy requests from Combined Server to Expo Metro

**UI/Visualization**:
- Chart rendering using react-native-chart-kit with react-native-svg
- Custom chart colors defined in Theme constants
- Support for pie charts (category breakdown) and bar charts (monthly trends)

**Development Tools**:
- TypeScript for type safety
- Expo development tools and hot reload
- Platform-specific code splitting (`.web.ts` extensions)

**Authentication** (Prepared):
- User context ready for authentication system integration
- Profile management UI in settings
- Currently using mock user data

**Performance Considerations**:
- New Architecture enabled for React Native
- React 19 with concurrent features
- Reanimated for performant animations
- Edge-to-edge display on Android

## Deployment Architecture

### Workflows

1. **Combined Server** (Port 5000)
   - Command: `node server/combined-server.js`
   - Serves Plaid API endpoints and proxies to Expo Metro
   - Externally accessible on port 5000 (only non-firewalled port)

2. **Expo Metro** (Port 8081)
   - Command: `npx expo start --tunnel --port 8081`
   - Metro bundler for React Native
   - Internal only, accessed via Combined Server proxy
   - Tunnel enabled for mobile device access via QR code

### URL Configuration

- **Web Platform**: Uses `window.location.origin` (automatically port 5000)
- **Mobile Platform**: Hardcoded Replit domain on port 5000 in `PlaidLinkModal.tsx`
- **Backend API**: All requests go to port 5000 (Combined Server)

## Recent Changes (October 2025)

### Plaid Integration URL Fix (October 6, 2025)
- **Fixed infinite loading issue**: Replaced all hardcoded URLs with dynamic environment-based detection
- **Backend URL Detection**: Updated `server/combined-server.js` to use `REPLIT_DEV_DOMAIN` environment variable (matches frontend)
- **Frontend URL Configuration**: Added `API_BASE_URL` to `app.config.js` for consistent backend URL access across platforms
- **Security Enhancement**: Implemented restrictive CORS policy with dynamic allowlist (replaced insecure `origin: true`)
- **Improved Error Handling**: Added detailed logging and error messages in PlaidLinkModal to surface actual Plaid errors
- **URLs Now Match**: Both frontend and backend use `https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev`

### Production Plaid Integration
- Replaced mock Plaid implementation with real API integration
- Implemented secure server-side token handling (access tokens never exposed to client)
- Created hybrid Plaid Link solution for web and mobile platforms
- Added support for 4 account types with appropriate Plaid products and data retrieval
- Built combined server architecture to work with Replit's port restrictions
- Configured workflows for optimal development experience with tunneling support

## Known Issues & Recommendations

1. **Plaid OAuth Redirect URI Configuration** (REQUIRED - Blocking Plaid Connection)
   - **Issue**: Plaid returns 400 error: "OAuth redirect URI must be configured in the developer dashboard"
   - **Action Required**: Add the following redirect URI to your Plaid dashboard:
     - `https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev/plaid-return`
   - **Steps**:
     1. Log in to [Plaid Dashboard](https://dashboard.plaid.com/)
     2. Navigate to Team Settings → API → Allowed redirect URIs
     3. Add the URL above
     4. Save changes
   - **Note**: This is the final step needed for Plaid connection to work

2. **Access Token Persistence**: Tokens stored in-memory (lost on server restart)
   - Recommend implementing durable storage (database) for production
   - Current Map-based storage is for development only

3. **Dynamic URL Management**: URLs now automatically detected from environment
   - Server and frontend both use `REPLIT_DEV_DOMAIN` for consistency
   - No manual URL updates needed when Replit domain changes
   - CORS policy dynamically allows appropriate origins only

## Development Notes

- App supports web preview at port 5000 (accessible via webview)
- Mobile testing available via Expo Go QR code scanning
- All Plaid API requests must go through port 5000 due to firewall restrictions
- WebView implementation handles Plaid Link for iOS/Android natively
