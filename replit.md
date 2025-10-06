# Expense Tracker Mobile Application

## Overview

This is a React Native expense tracking application built with Expo and TypeScript. The app allows users to manage personal expenses, view spending insights, and connect bank accounts through Plaid integration. It features a tab-based navigation system with Dashboard, Expenses, Insights, and Settings screens, supporting both light and dark themes.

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
- Modular modal components for user interactions (AddExpenseModal, PlaidLinkModal, etc.)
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
- Data models: User, Expenses, Categories, Bank Accounts, Pending Transactions

**Data Models**:
- User: Profile information, monthly income target
- Expenses: Amount, description, category, date, Plaid integration flag, budget exclusion flag
- Categories: Name, color (HSL), default/custom flag
- Bank Accounts: Account details for Plaid-connected institutions

### External Dependencies

**Third-Party Services**:

1. **Plaid Integration** (Planned/Mocked)
   - Bank account connection for automatic transaction import
   - Transaction syncing with date range selection
   - Mock implementation currently in place with simulated connection flow

2. **OpenAI/X.AI Integration**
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