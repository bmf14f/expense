import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra;
const supabaseUrl = extra?.supabaseUrl || process.env.SUPABASE_URL_EXPENSE || '';
const supabaseAnonKey = extra?.supabaseAnonKey || process.env.SUPABASE_ANON_KEY_EXPENSE || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Please configure SUPABASE_URL_EXPENSE and SUPABASE_ANON_KEY_EXPENSE in your secrets.');
  console.error('Current values:', { supabaseUrl: supabaseUrl ? '[SET]' : '[MISSING]', supabaseAnonKey: supabaseAnonKey ? '[SET]' : '[MISSING]' });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
