import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables from Constants.extra (which comes from app.config.js)
const getEnvVar = (key: string) => {
  // For web platform, try process.env first since .env should be loaded
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
    const envKey = key === 'supabaseUrl' ? 'SUPABASE_URL_EXPENSE' : 'SUPABASE_ANON_KEY_EXPENSE';
    if (process.env[envKey]) {
      return process.env[envKey];
    }
  }
  
  // Try multiple sources in order of preference
  const sources = [
    Constants.expoConfig?.extra,
    Constants.easConfig?.extra,
    Constants.manifest2?.extra,
    Constants.manifest?.extra
  ];
  
  for (const source of sources) {
    if (source?.[key]) {
      return source[key];
    }
  }
  
  // For web platform, try additional sources as fallback
  if (Platform.OS === 'web') {
    // Try accessing from global expo config
    if (typeof window !== 'undefined' && (window as any).__EXPO_PUBLIC_CONFIG__?.[key]) {
      return (window as any).__EXPO_PUBLIC_CONFIG__[key];
    }
    
    // Try direct access to Constants with different patterns
    const altSources = [
      (Constants as any).expoConfig?.extra,
      (Constants as any).manifest?.extra,
      (Constants as any).extra
    ];
    
    for (const source of altSources) {
      if (source?.[key]) {
        return source[key];
      }
    }
  }
  
  return '';
};

const supabaseUrl = getEnvVar('supabaseUrl');
const supabaseAnonKey = getEnvVar('supabaseAnonKey');

// Debug for all platforms to help troubleshoot
console.log('Supabase config debug:', {
  platform: Platform.OS,
  supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]',
  supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]',
  constantsAvailable: {
    expoConfig: !!Constants.expoConfig,
    expoConfigExtra: !!Constants.expoConfig?.extra,
    manifest2: !!Constants.manifest2,
    manifest2Extra: !!Constants.manifest2?.extra
  }
});

// Show more helpful error message
if (!supabaseUrl || !supabaseAnonKey) {
  const missingVars = [];
  if (!supabaseUrl) missingVars.push('SUPABASE_URL_EXPENSE');
  if (!supabaseAnonKey) missingVars.push('SUPABASE_ANON_KEY_EXPENSE');
  
  console.error('Missing Supabase environment variables. Please configure', missingVars.join(' and '), 'in your secrets.');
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