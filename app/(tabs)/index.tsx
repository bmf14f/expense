
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { PieChart } from 'react-native-chart-kit';
import AddExpenseModal from '@/components/modals/AddExpenseModal';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import {
  getProfile,
  getCategories,
  getExpenses,
  getPendingTransactions,
  updatePendingTransaction,
  deletePendingTransaction,
  createExpense,
  calculateCategoryBreakdown,
  Profile,
  Category,
  Expense,
  PendingTransaction,
} from '@/lib/database';

export default function Dashboard() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // State for data
  const [profile, setProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [pendingTransactions, setPendingTransactions] = useState<PendingTransaction[]>([]);
  
  // UI state
  const [selectedCategories, setSelectedCategories] = useState<{[key: string]: string}>({});
  const [showCategoryDropdown, setShowCategoryDropdown] = useState<{[key: string]: boolean}>({});
  const [showOptionsMenu, setShowOptionsMenu] = useState<{[key: string]: boolean}>({});

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const [profileData, categoriesData, expensesData, pendingData] = await Promise.all([
        getProfile(user.id),
        getCategories(user.id),
        getExpenses(user.id),
        getPendingTransactions(user.id),
      ]);

      setProfile(profileData);
      setCategories(categoriesData);
      setExpenses(expensesData);
      setPendingTransactions(pendingData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePendingTransaction = async (transaction: PendingTransaction, categoryId: string) => {
    if (!user) return;

    try {
      // Create expense from pending transaction
      const categoryName = categories.find(cat => cat.id === categoryId)?.name || 'Other';
      await createExpense({
        user_id: user.id,
        category_id: categoryId,
        amount: transaction.amount,
        description: transaction.description,
        date: transaction.transaction_date,
        exclude_from_budget: false,
        is_from_plaid: true,
        plaid_transaction_id: transaction.plaid_transaction_id,
      });

      // Delete pending transaction
      await deletePendingTransaction(transaction.id);
      
      Alert.alert('Success', `Transaction approved with category: ${categoryName}`);
      loadData(); // Reload data
    } catch (error) {
      console.error('Error approving transaction:', error);
      Alert.alert('Error', 'Failed to approve transaction. Please try again.');
    }
  };

  const handleDeletePendingTransaction = async (transactionId: string) => {
    Alert.alert('Confirm', 'Are you sure you want to delete this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePendingTransaction(transactionId);
            loadData();
          } catch (error) {
            console.error('Error deleting transaction:', error);
            Alert.alert('Error', 'Failed to delete transaction. Please try again.');
          }
        }
      }
    ]);
  };

  const handleMarkAsIncome = async (transactionId: string) => {
    try {
      await updatePendingTransaction(transactionId, { status: 'excluded' });
      Alert.alert('Success', 'Transaction marked as income');
      loadData();
    } catch (error) {
      console.error('Error marking as income:', error);
      Alert.alert('Error', 'Failed to mark as income. Please try again.');
    }
  };

  const handleExcludeFromBudget = async (transactionId: string) => {
    try {
      await updatePendingTransaction(transactionId, { status: 'excluded' });
      Alert.alert('Success', 'Transaction excluded from budget');
      loadData();
    } catch (error) {
      console.error('Error excluding from budget:', error);
      Alert.alert('Error', 'Failed to exclude from budget. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.foreground }]}>Loading...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[styles.errorText, { color: theme.foreground }]}>Failed to load profile data</Text>
      </View>
    );
  }

  const totalSpent = expenses.reduce((sum, expense) => 
    !expense.exclude_from_budget ? sum + expense.amount : sum, 0
  );
  const remaining = profile.monthly_income - totalSpent;
  const budgetUsed = (totalSpent / profile.monthly_income) * 100;

  const categoryBreakdown = calculateCategoryBreakdown(expenses, categories);
  const chartData = Object.entries(categoryBreakdown).map(([name, amount], index) => ({
    name,
    amount,
    color: `hsl(${index * 60}, 70%, 60%)`,
    legendFontColor: theme.foreground,
    legendFontSize: 12,
  }));

  const getBudgetColor = () => {
    if (budgetUsed >= 100) return 'hsl(0, 70%, 50%)';
    if (budgetUsed >= 80) return 'hsl(42, 92%, 56%)';
    return theme.primary;
  };

  const firstName = profile.full_name?.split(' ')[0] || 'User';

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.welcomeText, { color: theme.foreground }]}>
          Welcome back, {firstName}!
        </Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={() => setIsAddExpenseModalOpen(true)}
        >
          <Text style={styles.addButtonText}>+ Add Expense</Text>
        </TouchableOpacity>
      </View>

      {pendingTransactions.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.foreground }]}>
            New Transactions ({pendingTransactions.length})
          </Text>
          {pendingTransactions.map((transaction) => (
            <View key={transaction.id} style={[styles.pendingTransaction, { borderColor: theme.border }]}>
              <View style={styles.transactionLeft}>
                <View>
                  <Text style={[styles.transactionDescription, { color: theme.foreground }]}>
                    {transaction.description}
                  </Text>
                  <Text style={[styles.transactionDate, { color: theme.secondary }]}>
                    ${transaction.amount.toFixed(2)} • {new Date(transaction.transaction_date).toLocaleDateString()}
                  </Text>
                </View>
              </View>
              
              <View style={styles.transactionRight}>
                <TouchableOpacity 
                  style={[styles.categoryDropdownButton, { borderColor: theme.border, backgroundColor: theme.background }]}
                  onPress={() => setShowCategoryDropdown(prev => ({ ...prev, [transaction.id]: !prev[transaction.id] }))}
                >
                  <Text style={[styles.categoryDropdownText, { color: theme.foreground }]}>
                    {selectedCategories[transaction.id] || transaction.suggested_category_name || 'Select category'}
                  </Text>
                  <FontAwesome name="chevron-down" size={12} color={theme.foreground} />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.iconButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    const selectedCategoryId = categories.find(cat => cat.name === selectedCategories[transaction.id])?.id || transaction.suggested_category_id;
                    if (selectedCategoryId) {
                      handleApprovePendingTransaction(transaction, selectedCategoryId);
                    } else {
                      Alert.alert('Error', 'Please select a category first');
                    }
                  }}
                >
                  <FontAwesome name="check" size={16} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.iconButton, { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border }]}
                  onPress={() => handleDeletePendingTransaction(transaction.id)}
                >
                  <FontAwesome name="trash-o" size={16} color={theme.foreground} />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.iconButton, { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border }]}
                  onPress={() => setShowOptionsMenu(prev => ({ ...prev, [transaction.id]: !prev[transaction.id] }))}
                >
                  <FontAwesome name="ellipsis-v" size={16} color={theme.foreground} />
                </TouchableOpacity>
              </View>

              {showCategoryDropdown[transaction.id] && (
                <View style={[styles.dropdown, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  {categories.map((category) => (
                    <TouchableOpacity
                      key={category.id}
                      style={[styles.dropdownItem, { borderBottomColor: theme.border }]}
                      onPress={() => {
                        setSelectedCategories(prev => ({ ...prev, [transaction.id]: category.name }));
                        setShowCategoryDropdown(prev => ({ ...prev, [transaction.id]: false }));
                      }}
                    >
                      <Text style={[styles.dropdownItemText, { color: theme.foreground }]}>
                        {category.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {showOptionsMenu[transaction.id] && (
                <View style={[styles.optionsMenu, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <TouchableOpacity
                    style={[styles.optionsMenuItem, { borderBottomColor: theme.border }]}
                    onPress={() => {
                      handleMarkAsIncome(transaction.id);
                      setShowOptionsMenu(prev => ({ ...prev, [transaction.id]: false }));
                    }}
                  >
                    <FontAwesome name="plus-circle" size={16} color={theme.primary} />
                    <Text style={[styles.optionsMenuItemText, { color: theme.foreground }]}>
                      Mark as Income
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.optionsMenuItem}
                    onPress={() => {
                      handleExcludeFromBudget(transaction.id);
                      setShowOptionsMenu(prev => ({ ...prev, [transaction.id]: false }));
                    }}
                  >
                    <FontAwesome name="ban" size={16} color={theme.accent} />
                    <Text style={[styles.optionsMenuItemText, { color: theme.foreground }]}>
                      Exclude from Budget
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={styles.overviewGrid}>
        <View style={[styles.overviewCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>Monthly Income</Text>
          <Text style={[styles.overviewValue, { color: theme.primary }]}>
            ${profile.monthly_income.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.overviewCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>Spent This Month</Text>
          <Text style={[styles.overviewValue, { color: 'hsl(0, 70%, 50%)' }]}>
            ${totalSpent.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.overviewCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>Remaining</Text>
          <Text style={[styles.overviewValue, { color: remaining >= 0 ? theme.primary : 'hsl(0, 70%, 50%)' }]}>
            ${remaining.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.overviewCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>Budget Used</Text>
          <Text style={[styles.overviewValue, { color: getBudgetColor() }]}>
            {budgetUsed.toFixed(1)}%
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Budget Progress</Text>
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(budgetUsed, 100)}%`, backgroundColor: getBudgetColor() },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: theme.foreground }]}>
            ${totalSpent.toFixed(2)} of ${profile.monthly_income.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Recent Transactions</Text>
        {expenses.slice(0, 5).map((expense) => {
          const category = categories.find(cat => cat.id === expense.category_id);
          return (
            <View key={expense.id} style={styles.transactionRow}>
              <View style={styles.transactionLeft}>
                <Text style={[styles.transactionDescription, { color: theme.foreground }]}>
                  {expense.description}
                </Text>
                <Text style={[styles.transactionDate, { color: theme.secondary }]}>
                  {category?.name || 'Other'} • {new Date(expense.date).toLocaleDateString()}
                </Text>
              </View>
              <Text style={[styles.transactionAmount, { color: theme.foreground }]}>
                ${expense.amount.toFixed(2)}
              </Text>
            </View>
          );
        })}
        <TouchableOpacity style={styles.viewAllButton}>
          <Text style={[styles.viewAllText, { color: theme.primary }]}>View all →</Text>
        </TouchableOpacity>
      </View>

      {chartData.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.foreground }]}>Spending by Category</Text>
          <PieChart
            data={chartData}
            width={Dimensions.get('window').width - 60}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(26, 255, 146, ${opacity})`,
            }}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        </View>
      )}

      <AddExpenseModal
        visible={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        onSave={async (expenseData) => {
          if (!user) return;
          
          try {
            const categoryId = categories.find(cat => cat.name === expenseData.category)?.id;
            await createExpense({
              user_id: user.id,
              category_id: categoryId || null,
              amount: expenseData.amount,
              description: expenseData.description,
              date: expenseData.date.toISOString(),
              exclude_from_budget: expenseData.excludeFromBudget || false,
              is_from_plaid: false,
              plaid_transaction_id: null,
            });
            
            Alert.alert('Success', 'Expense added successfully!');
            setIsAddExpenseModalOpen(false);
            loadData(); // Reload data
          } catch (error) {
            console.error('Error adding expense:', error);
            Alert.alert('Error', 'Failed to add expense. Please try again.');
          }
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '700',
  },
  addButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  overviewCard: {
    width: '48%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
  },
  overviewLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  overviewValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  progressContainer: {
    gap: 10,
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    textAlign: 'center',
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  transactionLeft: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  viewAllButton: {
    marginTop: 10,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  pendingTransaction: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    position: 'relative',
  },
  transactionRight: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  categoryDropdownButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryDropdownText: {
    fontSize: 14,
    marginRight: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdown: {
    position: 'absolute',
    top: 80,
    left: 15,
    right: 180,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
  },
  dropdownItemText: {
    fontSize: 14,
  },
  optionsMenu: {
    position: 'absolute',
    top: 80,
    right: 15,
    width: 200,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  optionsMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    gap: 10,
  },
  optionsMenuItemText: {
    fontSize: 14,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
