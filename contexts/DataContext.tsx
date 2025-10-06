
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getProfile,
  getCategories,
  getExpenses,
  getBankAccounts,
  getPendingTransactions,
  createExpense,
  updateExpense,
  deleteExpense,
  createCategory,
  updateProfile,
  updatePendingTransaction,
  deletePendingTransaction,
  createBankAccount,
  Profile,
  Category,
  Expense,
  BankAccount,
  PendingTransaction,
} from '@/lib/database';

interface DataContextType {
  // Data states
  profile: Profile | null;
  categories: Category[];
  expenses: Expense[];
  bankAccounts: BankAccount[];
  pendingTransactions: PendingTransaction[];
  loading: boolean;
  
  // Data operations that auto-refresh
  refreshData: () => Promise<void>;
  
  // Expense operations
  addExpense: (expense: Omit<Expense, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  editExpense: (expenseId: string, updates: Partial<Expense>) => Promise<void>;
  removeExpense: (expenseId: string) => Promise<void>;
  
  // Category operations
  addCategory: (category: Omit<Category, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  
  // Profile operations
  updateUserProfile: (updates: Partial<Profile>) => Promise<void>;
  
  // Pending transaction operations
  updatePendingTransactionData: (transactionId: string, updates: Partial<PendingTransaction>) => Promise<void>;
  removePendingTransaction: (transactionId: string) => Promise<void>;
  
  // Bank account operations
  addBankAccount: (account: Omit<BankAccount, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [pendingTransactions, setPendingTransactions] = useState<PendingTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshData = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setCategories([]);
      setExpenses([]);
      setBankAccounts([]);
      setPendingTransactions([]);
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      const [profileData, categoriesData, expensesData, bankAccountsData, pendingData] = await Promise.all([
        getProfile(user.id),
        getCategories(user.id),
        getExpenses(user.id),
        getBankAccounts(user.id),
        getPendingTransactions(user.id),
      ]);

      setProfile(profileData);
      setCategories(categoriesData);
      setExpenses(expensesData);
      setBankAccounts(bankAccountsData);
      setPendingTransactions(pendingData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Expense operations with auto-refresh
  const addExpense = async (expense: Omit<Expense, 'id' | 'created_at' | 'updated_at'>) => {
    await createExpense(expense);
    await refreshData();
  };

  const editExpense = async (expenseId: string, updates: Partial<Expense>) => {
    await updateExpense(expenseId, updates);
    await refreshData();
  };

  const removeExpense = async (expenseId: string) => {
    await deleteExpense(expenseId);
    await refreshData();
  };

  // Category operations with auto-refresh
  const addCategory = async (category: Omit<Category, 'id' | 'created_at' | 'updated_at'>) => {
    await createCategory(category);
    await refreshData();
  };

  // Profile operations with auto-refresh
  const updateUserProfile = async (updates: Partial<Profile>) => {
    if (!user) return;
    await updateProfile(user.id, updates);
    await refreshData();
  };

  // Pending transaction operations with auto-refresh
  const updatePendingTransactionData = async (transactionId: string, updates: Partial<PendingTransaction>) => {
    await updatePendingTransaction(transactionId, updates);
    await refreshData();
  };

  const removePendingTransaction = async (transactionId: string) => {
    await deletePendingTransaction(transactionId);
    await refreshData();
  };

  // Bank account operations with auto-refresh
  const addBankAccount = async (account: Omit<BankAccount, 'id' | 'created_at' | 'updated_at'>) => {
    await createBankAccount(account);
    await refreshData();
  };

  const value: DataContextType = {
    profile,
    categories,
    expenses,
    bankAccounts,
    pendingTransactions,
    loading,
    refreshData,
    addExpense,
    editExpense,
    removeExpense,
    addCategory,
    updateUserProfile,
    updatePendingTransactionData,
    removePendingTransaction,
    addBankAccount,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
