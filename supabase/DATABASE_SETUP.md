# Supabase Database Setup Guide

## Database Schema Overview

This expense tracker uses Supabase for authentication and data storage with the following tables:

### Tables

1. **profiles** - User profile information (extends auth.users)
   - `id` (UUID, Primary Key, FK to auth.users)
   - `email` (TEXT)
   - `full_name` (TEXT)
   - `monthly_income` (DECIMAL, default: 5000.00)
   - Auto-created when users sign up via trigger

2. **categories** - Expense categories for organization
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, FK to profiles)
   - `name` (TEXT)
   - `color` (TEXT, HSL format)
   - `is_default` (BOOLEAN)

3. **expenses** - User expense records
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, FK to profiles)
   - `category_id` (UUID, FK to categories)
   - `amount` (DECIMAL)
   - `description` (TEXT)
   - `date` (TIMESTAMP)
   - `exclude_from_budget` (BOOLEAN)
   - `is_from_plaid` (BOOLEAN)
   - `plaid_transaction_id` (TEXT)

4. **pending_transactions** - Transactions awaiting categorization
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, FK to profiles)
   - `plaid_transaction_id` (TEXT)
   - `amount` (DECIMAL)
   - `description` (TEXT)
   - `transaction_date` (TIMESTAMP)
   - `suggested_category_id` (UUID, FK to categories)
   - `suggested_category_name` (TEXT)
   - `status` (TEXT, one of: pending, approved, rejected, excluded)
   - `updated_at` (TIMESTAMP, auto-updated)

5. **bank_accounts** - Connected bank accounts (Plaid integration)
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, FK to profiles)
   - `plaid_account_id` (TEXT)
   - `plaid_access_token` (TEXT)
   - `institution_name` (TEXT)
   - `account_name` (TEXT)
   - `account_type` (TEXT)
   - `account_subtype` (TEXT)
   - `mask` (TEXT, last 4 digits of account)
   - `current_balance` (DECIMAL)
   - `last_synced_at` (TIMESTAMP)
   - `is_active` (BOOLEAN)

## How to Set Up Your Database

### Step 1: Access Your Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Navigate to your project
3. Click on "SQL Editor" in the left sidebar

### Step 2: Run the Migration

1. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
2. Paste it into the SQL Editor
3. Click "Run" to execute the migration
4. Wait for confirmation that all commands completed successfully

### Step 3: Verify the Setup

1. Go to "Table Editor" in the left sidebar
2. You should see all 5 tables: profiles, categories, expenses, pending_transactions, bank_accounts
3. Click on each table to verify the structure

### Step 4: Check Row Level Security (RLS)

1. Go to "Authentication" > "Policies" in the left sidebar
2. Verify that policies exist for all tables
3. Each table should have policies ensuring users can only access their own data

## Security Features

### Row Level Security (RLS)

All tables have RLS enabled with policies that ensure:
- Users can only view, insert, update, and delete their own data
- No user can access another user's expenses, categories, or transactions
- Profile data is automatically created when a user signs up

### Best Practices

- The `SUPABASE_ANON_KEY_EXPENSE` is safe to expose in your client app
- Security is enforced through RLS policies, not by hiding the key
- Always test your auth flows in development before deploying
- Keep your `SUPABASE_URL_EXPENSE` and `SUPABASE_ANON_KEY_EXPENSE` in Replit Secrets

## Default Data

After users sign up, you may want to create default categories for them. This can be done:
- In the app during onboarding
- Via a database trigger
- Using a server-side function

The app will handle creating default categories during the user onboarding flow.

## Need Help?

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
