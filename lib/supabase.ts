
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables with proper fallback logic
const getEnvVar = (key: string): string => {
  // For web platform, check process.env first
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  
  // Try Constants for native platforms
  const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra ?? Constants.manifest?.extra;
  if (extra && extra[key]) {
    return extra[key];
  }
  
  // Try direct access to process.env as fallback
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  
  return '';
};

// Try different key formats to access the environment variables
const supabaseUrl = getEnvVar('SUPABASE_URL_EXPENSE') || 
                   getEnvVar('supabaseUrl') || 
                   (typeof window !== 'undefined' && (window as any).ENV?.SUPABASE_URL_EXPENSE) ||
                   '';

const supabaseAnonKey = getEnvVar('SUPABASE_ANON_KEY_EXPENSE') || 
                       getEnvVar('supabaseAnonKey') || 
                       (typeof window !== 'undefined' && (window as any).ENV?.SUPABASE_ANON_KEY_EXPENSE) ||
                       '';

// Enhanced logging for debugging
console.log('Platform:', Platform.OS);
console.log('Environment check:', {
  hasConstants: !!Constants.expoConfig?.extra,
  hasProcessEnv: typeof process !== 'undefined' && !!process.env,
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

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder-key', 
  {
    auth: {
      storage: Platform.OS === 'web' ? webStorage : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
