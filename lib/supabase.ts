
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables with proper fallback logic for Replit
const getEnvVar = (key: string): string => {
  // For web - check window.ENV first (injected by HTML)
  if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).ENV && (window as any).ENV[key]) {
    return (window as any).ENV[key];
  }
  
  // For native/server - check process.env
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  
  // Try Constants for Expo (fallback)
  const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra ?? Constants.manifest?.extra;
  if (extra && extra[key]) {
    return extra[key];
  }
  
  return '';
};

const supabaseUrl = getEnvVar('SUPABASE_URL_EXPENSE');
const supabaseAnonKey = getEnvVar('SUPABASE_ANON_KEY_EXPENSE');

// Debug logging
console.log('Supabase config:', {
  platform: Platform.OS,
  supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]',
  supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]'
});

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Please configure SUPABASE_URL_EXPENSE and SUPABASE_ANON_KEY_EXPENSE in your secrets.');
  console.error('Current values:', { 
    supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]', 
    supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]' 
  });
}

const webStorage = {
  getItem: (key: string) => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(key);
  },
  setItem: (key: string, value: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  },
  removeItem: (key: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  },
};

// Only create Supabase client if we have valid credentials
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ CRITICAL: Supabase not configured properly!');
  console.error('Please add these to your Replit Secrets:');
  console.error('- SUPABASE_URL_EXPENSE');
  console.error('- SUPABASE_ANON_KEY_EXPENSE');
}

export const supabase = createClient(
  supabaseUrl || 'https://missing-url.supabase.co', 
  supabaseAnonKey || 'missing-key', 
  {
    auth: {
      storage: Platform.OS === 'web' ? webStorage : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
