export const mockUser = {
  id: '1',
  email: 'user@example.com',
  firstName: 'John',
  lastName: 'Doe',
  profileImageUrl: null,
  monthlyIncome: 5000,
};

export const mockCategories = [
  { id: '1', name: 'Food', color: 'hsl(203.8863, 88.2845%, 53.1373%)', isDefault: true },
  { id: '2', name: 'Transport', color: 'hsl(159.7826, 100%, 36.0784%)', isDefault: true },
  { id: '3', name: 'Shopping', color: 'hsl(42.0290, 92.8251%, 56.2745%)', isDefault: true },
  { id: '4', name: 'Entertainment', color: 'hsl(147.1429, 78.5047%, 41.9608%)', isDefault: true },
  { id: '5', name: 'Utilities', color: 'hsl(341.4894, 75.2000%, 50.9804%)', isDefault: true },
  { id: '6', name: 'Healthcare', color: 'hsl(280, 65%, 60%)', isDefault: true },
  { id: '7', name: 'Other', color: 'hsl(0, 0%, 50%)', isDefault: true },
];

export const mockExpenses = [
  {
    id: '1',
    amount: 45.99,
    description: 'Grocery Shopping',
    category: 'Food',
    date: new Date('2025-10-05'),
    isFromPlaid: false,
    excludeFromBudget: false,
  },
  {
    id: '2',
    amount: 12.50,
    description: 'Uber Ride',
    category: 'Transport',
    date: new Date('2025-10-04'),
    isFromPlaid: false,
    excludeFromBudget: false,
  },
  {
    id: '3',
    amount: 89.99,
    description: 'New Shoes',
    category: 'Shopping',
    date: new Date('2025-10-03'),
    isFromPlaid: false,
    excludeFromBudget: false,
  },
  {
    id: '4',
    amount: 25.00,
    description: 'Movie Tickets',
    category: 'Entertainment',
    date: new Date('2025-10-02'),
    isFromPlaid: false,
    excludeFromBudget: false,
  },
  {
    id: '5',
    amount: 150.00,
    description: 'Electric Bill',
    category: 'Utilities',
    date: new Date('2025-10-01'),
    isFromPlaid: false,
    excludeFromBudget: false,
  },
];

export const mockPendingTransactions = [
  {
    id: '1',
    amount: 32.45,
    description: 'Starbucks Coffee',
    suggestedCategory: 'Food',
    date: new Date('2025-10-06'),
    status: 'pending',
  },
  {
    id: '2',
    amount: 18.99,
    description: 'Netflix Subscription',
    suggestedCategory: 'Entertainment',
    date: new Date('2025-10-06'),
    status: 'pending',
  },
];

export const mockBankAccounts = [
  {
    id: '1',
    accountName: 'Chase Checking',
    accountType: 'checking',
    mask: '1234',
    currentBalance: 2450.75,
    lastSyncAt: new Date('2025-10-06'),
  },
  {
    id: '2',
    accountName: 'Capital One Credit Card',
    accountType: 'credit',
    mask: '5678',
    currentBalance: -320.50,
    lastSyncAt: new Date('2025-10-06'),
  },
];

export const generateMonthlyData = () => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  return months.map((month, index) => ({
    month,
    spending: Math.floor(Math.random() * 1500) + 2000,
  }));
};

export const calculateCategoryBreakdown = (expenses: typeof mockExpenses) => {
  const breakdown: { [key: string]: number } = {};
  expenses.forEach((expense) => {
    if (!expense.excludeFromBudget) {
      breakdown[expense.category] = (breakdown[expense.category] || 0) + expense.amount;
    }
  });
  return breakdown;
};
