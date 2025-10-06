
import { supabase } from './supabase';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  monthly_income: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  description: string;
  date: string;
  exclude_from_budget: boolean;
  created_at: string;
  updated_at: string;
}

// Profile operations
export const getProfile = async (userId: string): Promise<Profile | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching profile:', error);
    return null;
  }
  return data;
};

export const updateProfile = async (userId: string, updates: Partial<Profile>) => {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating profile:', error);
    throw error;
  }
  return data;
};

// Category operations
export const getCategories = async (userId: string): Promise<Category[]> => {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('name');

  if (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
  return data || [];
};

export const createCategory = async (category: Omit<Category, 'id' | 'created_at' | 'updated_at'>) => {
  const { data, error } = await supabase
    .from('categories')
    .insert(category)
    .select()
    .single();

  if (error) {
    console.error('Error creating category:', error);
    throw error;
  }
  return data;
};

export const createDefaultCategories = async (userId: string) => {
  const defaultCategories = [
    { name: 'Food', color: 'hsl(203.8863, 88.2845%, 53.1373%)', is_default: true },
    { name: 'Transport', color: 'hsl(159.7826, 100%, 36.0784%)', is_default: true },
    { name: 'Shopping', color: 'hsl(42.0290, 92.8251%, 56.2745%)', is_default: true },
    { name: 'Entertainment', color: 'hsl(147.1429, 78.5047%, 41.9608%)', is_default: true },
    { name: 'Utilities', color: 'hsl(341.4894, 75.2000%, 50.9804%)', is_default: true },
    { name: 'Healthcare', color: 'hsl(280, 65%, 60%)', is_default: true },
    { name: 'Other', color: 'hsl(0, 0%, 50%)', is_default: true },
  ];

  const categoriesToInsert = defaultCategories.map(cat => ({
    ...cat,
    user_id: userId
  }));

  const { data, error } = await supabase
    .from('categories')
    .insert(categoriesToInsert)
    .select();

  if (error) {
    console.error('Error creating default categories:', error);
    throw error;
  }
  return data;
};

// Expense operations
export const getExpenses = async (userId: string): Promise<Expense[]> => {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false });

  if (error) {
    console.error('Error fetching expenses:', error);
    return [];
  }
  return data || [];
};

export const createExpense = async (expense: Omit<Expense, 'id' | 'created_at' | 'updated_at'>) => {
  const { data, error } = await supabase
    .from('expenses')
    .insert(expense)
    .select()
    .single();

  if (error) {
    console.error('Error creating expense:', error);
    throw error;
  }
  return data;
};

export const updateExpense = async (expenseId: string, updates: Partial<Expense>) => {
  const { data, error } = await supabase
    .from('expenses')
    .update(updates)
    .eq('id', expenseId)
    .select()
    .single();

  if (error) {
    console.error('Error updating expense:', error);
    throw error;
  }
  return data;
};

export const deleteExpense = async (expenseId: string) => {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId);

  if (error) {
    console.error('Error deleting expense:', error);
    throw error;
  }
};

// No additional operations needed for simplified expense tracking

// Utility functions
export const calculateCategoryBreakdown = (expenses: Expense[], categories: Category[]) => {
  const breakdown: { [key: string]: number } = {};
  const categoryMap = categories.reduce((acc, cat) => {
    acc[cat.id] = cat.name;
    return acc;
  }, {} as { [key: string]: string });

  expenses.forEach((expense) => {
    if (!expense.exclude_from_budget && expense.category_id) {
      const categoryName = categoryMap[expense.category_id] || 'Other';
      breakdown[categoryName] = (breakdown[categoryName] || 0) + expense.amount;
    }
  });
  return breakdown;
};

export interface BankAccount {
  id: string;
  user_id: string;
  plaid_account_id: string;
  plaid_access_token: string;
  institution_name: string;
  account_name: string;
  account_type: string | null;
  account_subtype: string | null;
  mask: string | null;
  current_balance: number | null;
  last_synced_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PendingTransaction {
  id: string;
  user_id: string;
  plaid_transaction_id: string | null;
  amount: number;
  description: string;
  transaction_date: string;
  suggested_category_id: string | null;
  suggested_category_name: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

// Bank account operations
export const getBankAccounts = async (userId: string): Promise<BankAccount[]> => {
  const { data, error } = await supabase
    .from('bank_accounts')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching bank accounts:', error);
    return [];
  }
  return data || [];
};

export const createBankAccount = async (account: Omit<BankAccount, 'id' | 'created_at' | 'updated_at'>) => {
  const { data, error } = await supabase
    .from('bank_accounts')
    .insert(account)
    .select()
    .single();

  if (error) {
    console.error('Error creating bank account:', error);
    throw error;
  }
  return data;
};

// Pending transaction operations
export const getPendingTransactions = async (userId: string): Promise<PendingTransaction[]> => {
  const { data, error } = await supabase
    .from('pending_transactions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'pending')
    .order('transaction_date', { ascending: false });

  if (error) {
    console.error('Error fetching pending transactions:', error);
    return [];
  }
  return data || [];
};

export const updatePendingTransaction = async (transactionId: string, updates: Partial<PendingTransaction>) => {
  const { data, error } = await supabase
    .from('pending_transactions')
    .update(updates)
    .eq('id', transactionId)
    .select()
    .single();

  if (error) {
    console.error('Error updating pending transaction:', error);
    throw error;
  }
  return data;
};

export const deletePendingTransaction = async (transactionId: string) => {
  const { error } = await supabase
    .from('pending_transactions')
    .delete()
    .eq('id', transactionId);

  if (error) {
    console.error('Error deleting pending transaction:', error);
    throw error;
  }
};

export const generateMonthlyData = (expenses: Expense[]) => {
  const monthlyData: { [key: string]: number } = {};
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  expenses.forEach((expense) => {
    const date = new Date(expense.date);
    const monthKey = months[date.getMonth()];
    monthlyData[monthKey] = (monthlyData[monthKey] || 0) + expense.amount;
  });

  return months.map((month) => ({
    month,
    spending: monthlyData[month] || 0,
  }));
};
