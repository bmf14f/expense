// Import dotenv first
require('dotenv').config();

// Load environment variables
const SUPABASE_URL_EXPENSE = process.env.SUPABASE_URL_EXPENSE;
const SUPABASE_ANON_KEY_EXPENSE = process.env.SUPABASE_ANON_KEY_EXPENSE;

// Debug: Check if environment variables are loaded in config
console.log('App config environment check:', {
  SUPABASE_URL_EXPENSE: SUPABASE_URL_EXPENSE ? '[SET]' : '[MISSING]',
  SUPABASE_ANON_KEY_EXPENSE: SUPABASE_ANON_KEY_EXPENSE ? '[SET]' : '[MISSING]'
});

// Get API base URL (backend server)
const getApiBaseUrl = () => {
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
    return `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
  }
  return 'http://localhost:5000';
};

const API_BASE_URL = getApiBaseUrl();

// Environment variables configured

export default {
  expo: {
    name: "expense-tracker",
    slug: "expense-tracker",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "expensetracker",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png",
      config: {
        supabaseUrl: SUPABASE_URL_EXPENSE || '',
        supabaseAnonKey: SUPABASE_ANON_KEY_EXPENSE || ''
      }
    },
    plugins: [
      "expo-router"
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      supabaseUrl: SUPABASE_URL_EXPENSE || '',
      supabaseAnonKey: SUPABASE_ANON_KEY_EXPENSE || '',
      apiBaseUrl: API_BASE_URL,
    }
  }
};