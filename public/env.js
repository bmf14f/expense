
// This file will be served statically and loaded by the web app
window.ENV = {
  SUPABASE_URL_EXPENSE: process.env.SUPABASE_URL_EXPENSE || '',
  SUPABASE_ANON_KEY_EXPENSE: process.env.SUPABASE_ANON_KEY_EXPENSE || ''
};
