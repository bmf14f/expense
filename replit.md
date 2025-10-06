# Expense Tracker Mobile Application

## Overview

This is a React Native expense tracking application built with Expo and TypeScript. The app allows users to manage personal expenses and view spending insights. It features a tab-based navigation system with Dashboard, Expenses, Insights, and Settings screens, supporting both light and dark themes.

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
- Modular modal components for user interactions (AddExpenseModal)
- Reusable themed components (Text, View) that automatically adapt to current theme
- Icon system using FontAwesome and Expo vector icons

**Navigation Structure**:
- File-based routing with Expo Router
- Main tab screens: Dashboard (`index.tsx`), Expenses, Insights, Settings
- Modal routes for overlays and dialogs
- Deep linking support with custom scheme "expensetracker"

### Data Layer

**Data Storage Strategy**:
- Currently using mock data (`constants/mockData.ts`) for development
- Prepared for database integration (likely AsyncStorage or future backend)
- Data models: User, Expenses, Categories

**Data Models**:
- User: Profile information, monthly income target
- Expenses: Amount, description, category, date, budget exclusion flag
- Categories: Name, color (HSL), default/custom flag

### Backend Architecture

**Combined Server Setup** (Port 5000)
- **Reason**: Only port 5000 is externally accessible in Replit environment (all other ports are firewalled)
- **Implementation**: Express server (`server/combined-server.js`) that:
  1. Proxies all requests to Expo Metro bundler (port 8081)
  2. Uses `http-proxy-middleware` for seamless proxying

**Server Components**:
1. **Expo Metro Proxy**:
   - All requests forwarded to `http://localhost:8081`
   - WebSocket support enabled for hot reloading
   - CORS configured for cross-origin requests

### External Dependencies

**Third-Party Services**:

1. **X.AI Integration**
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
- **React Native Gesture Handler & Reanimated**: Touch interactions and animations
- **AsyncStorage**: Local data persistence
- **Radix UI**: Dialog/modal primitives (for web compatibility)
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
   - Proxies requests to Expo Metro bundler
   - Externally accessible on port 5000 (only non-firewalled port)

2. **Expo Metro** (Port 8081)
   - Command: `npx expo start --tunnel --port 8081`
   - Metro bundler for React Native
   - Internal only, accessed via Combined Server proxy
   - Tunnel enabled for mobile device access via QR code

### URL Configuration

- **Web Platform**: Uses `window.location.origin` (automatically port 5000)
- **Mobile Platform**: Uses environment-based URL detection
- **Backend API**: All requests go to port 5000 (Combined Server)

## Recent Changes (October 2025)

### Complete Codebase Cleanup (October 6, 2025)
- **Plaid Integration Removal**: 
  - Removed all Plaid integration code (server endpoints, modal components, UI references)
  - Simplified server to only handle Expo Metro proxying
  - Removed "Connect Bank" button and account type selection modals from expenses screen
  - Uninstalled plaid and react-native-webview packages

- **Legacy Code Cleanup** (~400+ lines removed):
  - Deleted unused Expo template files (EditScreenInfo.tsx, ExternalLink.tsx, StyledText.tsx, modal.tsx)
  - Removed BankAccount and PendingTransaction interfaces from database layer (~103 lines)
  - Removed pending transaction feature from dashboard (~109 lines)
  - Deleted unused modal components (BatchCategorizationModal.tsx, SyncProgressModal.tsx)
  - Cleaned up is_from_plaid and plaid_transaction_id references from expense creation

- **Result**: Cleaner, more maintainable codebase focused on manual expense tracking with AI insights

### Dynamic URL Management
- Server and frontend both use `REPLIT_DEV_DOMAIN` for consistency
- No manual URL updates needed when Replit domain changes
- CORS policy dynamically allows appropriate origins only

## Known Issues & Recommendations

1. **Data Persistence**: Currently using mock data
   - Recommend implementing database integration (Supabase or similar)
   - AsyncStorage prepared for local data caching

2. **Authentication**: User authentication system not yet implemented
   - UI components ready for integration
   - Consider using Supabase Auth or similar service

## Development Notes

- App supports web preview at port 5000 (accessible via webview)
- Mobile testing available via Expo Go QR code scanning
- All backend requests must go through port 5000 due to firewall restrictions
