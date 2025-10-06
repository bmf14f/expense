import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables from Constants.extra (which comes from app.config.js)
const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra ?? Constants.manifest?.extra;

// For web platform, try different access patterns
const getEnvVar = (key: string) => {
  // Try extra object first
  if (extra?.[key]) return extra[key];
  
  // For web builds, try accessing Constants directly
  if (Platform.OS === 'web') {
    // Try all possible constant sources
    const webValue = Constants.expoConfig?.extra?.[key] || 
                    Constants.manifest2?.extra?.[key] || 
                    Constants.manifest?.extra?.[key] ||
                    // Try accessing from global expo config
                    (typeof window !== 'undefined' && (window as any).__EXPO_PUBLIC_CONFIG__?.[key]);
    
    if (webValue) return webValue;
    
    // Last resort: Try to get from process.env for web builds (if available)
    if (typeof process !== 'undefined' && process.env) {
      const envKey = key === 'supabaseUrl' ? 'SUPABASE_URL_EXPENSE' : 'SUPABASE_ANON_KEY_EXPENSE';
      return process.env[envKey] || '';
    }
  }
  
  return '';
};

const supabaseUrl = getEnvVar('supabaseUrl');
const supabaseAnonKey = getEnvVar('supabaseAnonKey');

// Debug for web platform
if (Platform.OS === 'web') {
  console.log('Web platform Supabase debug:', {
    extra: extra,
    extraKeys: extra ? Object.keys(extra) : 'None',
    supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]',
    supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]',
    constants: {
      expoConfig: !!Constants.expoConfig,
      manifest2: !!Constants.manifest2,
      manifest: !!Constants.manifest
    },
    // Check all possible paths for debugging
    allPaths: {
      'Constants.expoConfig?.extra': Constants.expoConfig?.extra,
      'Constants.manifest2?.extra': Constants.manifest2?.extra,
      'Constants.manifest?.extra': Constants.manifest?.extra,
      'typeof window': typeof window,
      'window.__EXPO_PUBLIC_CONFIG__': typeof window !== 'undefined' ? (window as any).__EXPO_PUBLIC_CONFIG__ : 'N/A'
    }
  });
}

// Only show warning if both values are missing (fallback safety)
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️  Supabase configuration incomplete - some features may not work properly');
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