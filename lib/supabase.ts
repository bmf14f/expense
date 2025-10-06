import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables from Constants.extra (which comes from app.config.js)
const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra ?? Constants.manifest?.extra;

// Try multiple ways to access the environment variables
const supabaseUrl = extra?.supabaseUrl || 
                   Constants.expoConfig?.extra?.supabaseUrl || 
                   Constants.manifest?.extra?.supabaseUrl || 
                   '';
const supabaseAnonKey = extra?.supabaseAnonKey || 
                       Constants.expoConfig?.extra?.supabaseAnonKey || 
                       Constants.manifest?.extra?.supabaseAnonKey || 
                       '';

// Debug logging
console.log('Supabase config debug:', {
  platform: Platform.OS,
  extra: extra,
  extraKeys: extra ? Object.keys(extra) : 'None',
  rawSupabaseUrl: extra?.supabaseUrl,
  rawSupabaseKey: extra?.supabaseAnonKey,
  finalUrl: supabaseUrl ? '[SET]' : '[MISSING]',
  finalKey: supabaseAnonKey ? '[SET]' : '[MISSING]'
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