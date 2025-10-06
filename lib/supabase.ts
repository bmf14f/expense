import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables from Constants.extra (which comes from app.config.js)
const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra ?? Constants.manifest?.extra;

// Use environment variables from app config (which gets them from Replit Secrets)
const supabaseUrl = extra?.supabaseUrl || '';
const supabaseAnonKey = extra?.supabaseAnonKey || '';

// Debug logging
console.log('Supabase config:', {
  platform: Platform.OS,
  supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]',
  supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]',
  extra: extra ? 'Available' : 'Missing',
  extraKeys: extra ? Object.keys(extra) : 'None'
});

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️  Supabase environment variables not properly configured.');
  console.warn('Add SUPABASE_URL_EXPENSE and SUPABASE_ANON_KEY_EXPENSE to your Replit Secrets.');
  console.warn('Current values:', {
    supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]',
    supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]'
  });
  console.warn('App will continue with placeholder values but Supabase features will not work.');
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