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