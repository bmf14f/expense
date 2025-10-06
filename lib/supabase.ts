import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables - try direct process.env first for web builds
const getEnvVar = (key: string) => {
  // For web platform, try process.env directly first
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
    const envKey = key === 'supabaseUrl' ? 'SUPABASE_URL_EXPENSE' : 'SUPABASE_ANON_KEY_EXPENSE';
    const envValue = process.env[envKey];
    if (envValue) {
      console.log(`Found ${envKey} in process.env:`, envValue ? '[SET]' : '[MISSING]');
      return envValue;
    }
  }

  // Fallback to Constants.expoConfig.extra
  const extraValue = Constants.expoConfig?.extra?.[key];
  if (extraValue) {
    console.log(`Found ${key} in Constants.expoConfig.extra:`, extraValue ? '[SET]' : '[MISSING]');
    return extraValue;
  }

  console.log(`Environment variable ${key} not found in any source`);
  return '';
};

const supabaseUrl = getEnvVar('supabaseUrl');
const supabaseAnonKey = getEnvVar('supabaseAnonKey');

// Debug for all platforms to help troubleshoot
console.log('Supabase config debug:', {
  platform: Platform.OS,
  supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]',
  supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]',
  processEnv: typeof process !== 'undefined' ? 'available' : 'not available',
  constantsAvailable: {
    expoConfig: !!Constants.expoConfig,
    expoConfigExtra: !!Constants.expoConfig?.extra,
  }
});

// Show more helpful error message
if (!supabaseUrl || !supabaseAnonKey) {
  const missingVars = [];
  if (!supabaseUrl) missingVars.push('SUPABASE_URL_EXPENSE');
  if (!supabaseAnonKey) missingVars.push('SUPABASE_ANON_KEY_EXPENSE');

  console.error('Missing Supabase environment variables. Please configure', missingVars.join(' and '), 'in your .env file.');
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