
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AddExpenseModal from '@/components/modals/AddExpenseModal';
import BatchCategorizationModal from '@/components/modals/BatchCategorizationModal';
import PlaidLinkModal from '@/components/modals/PlaidLinkModal';
import SyncProgressModal from '@/components/modals/SyncProgressModal';
import AccountTypeSelectionModal, { AccountType } from '@/components/modals/AccountTypeSelectionModal';
import {
  Category,
  Expense,
} from '@/lib/database';

export default function ExpensesPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { categories, expenses, loading, removeExpense, addExpense } = useData();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('This Month');
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [isBatchCategorizationModalOpen, setIsBatchCategorizationModalOpen] = useState(false);
  const [isAccountTypeModalOpen, setIsAccountTypeModalOpen] = useState(false);
  const [isPlaidLinkModalOpen, setIsPlaidLinkModalOpen] = useState(false);
  const [isSyncProgressModalOpen, setIsSyncProgressModalOpen] = useState(false);
  const [selectedAccountType, setSelectedAccountType] = useState<AccountType | null>(null);

  const handleDeleteExpense = async (expenseId: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeExpense(expenseId);
            } catch (error) {
              console.error('Error deleting expense:', error);
              Alert.alert('Error', 'Failed to delete expense. Please try again.');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.foreground }]}>Loading...</Text>
      </View>
    );
  }

  const filteredExpenses = expenses.filter((expense) => {
    const category = categories.find(cat => cat.id === expense.category_id);
    const matchesSearch = expense.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || category?.name === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const groupedExpenses = filteredExpenses.reduce((groups: any, expense) => {
    const expenseDate = new Date(expense.date);
    const monthYear = `${expenseDate.toLocaleString('default', { month: 'long' })} ${expenseDate.getFullYear()}`;
    if (!groups[monthYear]) {
      groups[monthYear] = [];
    }
    groups[monthYear].push(expense);
    return groups;
  }, {});

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.pageTitle, { color: theme.foreground }]}>Expenses</Text>
          <Text style={[styles.pageSubtitle, { color: theme.secondary }]}>Track and manage your spending</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={[styles.headerButton, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => setIsAccountTypeModalOpen(true)}
          >
            <FontAwesome name="link" size={14} color={theme.foreground} />
            <Text style={[styles.headerButtonText, { color: theme.foreground }]}>Connect Bank</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.headerButton, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => setIsSyncProgressModalOpen(true)}
          >
            <FontAwesome name="calendar" size={14} color={theme.foreground} />
            <Text style={[styles.headerButtonText, { color: theme.foreground }]}>Sync Transactions</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.headerButton, styles.addButton, { backgroundColor: theme.primary }]}
            onPress={() => setIsAddExpenseModalOpen(true)}
          >
            <FontAwesome name="plus" size={14} color="#fff" />
            <Text style={[styles.headerButtonText, { color: '#fff' }]}>Add Expense</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.filters, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.filterRow}>
          <TouchableOpacity style={[styles.dropdown, { borderColor: theme.border, backgroundColor: theme.background }]}>
            <Text style={[styles.dropdownText, { color: theme.foreground }]}>
              {selectedCategory === 'all' ? 'All Categories' : selectedCategory}
            </Text>
            <FontAwesome name="chevron-down" size={12} color={theme.secondary} />
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.dropdown, { borderColor: theme.border, backgroundColor: theme.background }]}>
            <Text style={[styles.dropdownText, { color: theme.foreground }]}>{selectedPeriod}</Text>
            <FontAwesome name="chevron-down" size={12} color={theme.secondary} />
          </TouchableOpacity>
          
          <TextInput
            style={[styles.searchInput, { borderColor: theme.border, color: theme.foreground, backgroundColor: theme.background }]}
            placeholder="Search expenses..."
            placeholderTextColor={theme.secondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView style={styles.expensesList} contentContainerStyle={styles.expensesListContent}>
        {Object.keys(groupedExpenses).length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.secondary }]}>
            No expenses found. Try adjusting your filters or add some expenses.
          </Text>
        ) : (
          Object.entries(groupedExpenses).map(([monthYear, monthExpenses]: [string, any]) => (
            <View key={monthYear} style={styles.monthGroup}>
              <Text style={[styles.monthHeader, { color: theme.primary }]}>{monthYear}</Text>
              {monthExpenses.map((expense: Expense) => {
                const category = categories.find(cat => cat.id === expense.category_id);
                const getCategoryIcon = (catName: string) => {
                  const name = catName?.toLowerCase() || '';
                  if (name.includes('food') || name.includes('restaurant')) return 'cutlery';
                  if (name.includes('transport') || name.includes('car')) return 'car';
                  if (name.includes('shopping')) return 'shopping-bag';
                  if (name.includes('entertainment')) return 'film';
                  if (name.includes('bills') || name.includes('utilities')) return 'home';
                  if (name.includes('health')) return 'medkit';
                  return 'circle';
                };
                return (
                  <View
                    key={expense.id}
                    style={[styles.expenseRow, { backgroundColor: theme.card, borderColor: theme.border }]}
                  >
                    <View style={styles.expenseLeft}>
                      <View style={[styles.expenseIconContainer, { backgroundColor: '#FDB441' }]}>
                        <FontAwesome name={getCategoryIcon(category?.name || '')} size={18} color="#fff" />
                      </View>
                      <View style={styles.expenseInfo}>
                        <Text style={[styles.expenseDescription, { color: theme.foreground }]}>
                          {expense.description}
                        </Text>
                        <Text style={[styles.expenseCategory, { color: theme.secondary }]}>
                          {category?.name || 'Other'} • {new Date(expense.date).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })}
                          {expense.is_from_plaid && (
                            <Text style={[styles.autoBadge, { color: theme.secondary }]}> • Auto-imported</Text>
                          )}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.expenseRight}>
                      <Text style={[styles.expenseAmount, { color: theme.foreground }]}>
                        -${expense.amount.toFixed(2)}
                      </Text>
                      <View style={styles.expenseActions}>
                        <TouchableOpacity style={styles.iconButton}>
                          <FontAwesome name="edit" size={16} color={theme.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.iconButton} onPress={() => handleDeleteExpense(expense.id)}>
                          <FontAwesome name="trash" size={16} color="#E74C3C" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}
        {filteredExpenses.length > 10 && (
          <TouchableOpacity style={[styles.loadMoreButton, { borderColor: theme.border }]}>
            <Text style={[styles.loadMoreText, { color: theme.primary }]}>Load More</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <AddExpenseModal
        visible={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        onSave={async (expenseData) => {
          if (!user) return;
          
          try {
            const categoryId = categories.find(cat => cat.name === expenseData.category)?.id;
            await addExpense({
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
          } catch (error) {
            console.error('Error adding expense:', error);
            Alert.alert('Error', 'Failed to add expense. Please try again.');
          }
        }}
      />

      <BatchCategorizationModal
        visible={isBatchCategorizationModalOpen}
        onClose={() => setIsBatchCategorizationModalOpen(false)}
        onConfirm={() => {
          Alert.alert('Success', 'Categories updated successfully!');
          setIsBatchCategorizationModalOpen(false);
        }}
        matchingTransactions={[]}
        category="Food"
      />

      <AccountTypeSelectionModal
        visible={isAccountTypeModalOpen}
        onClose={() => setIsAccountTypeModalOpen(false)}
        onSelect={(accountType) => {
          setSelectedAccountType(accountType);
          setIsPlaidLinkModalOpen(true);
        }}
      />

      <PlaidLinkModal
        visible={isPlaidLinkModalOpen}
        onClose={() => {
          setIsPlaidLinkModalOpen(false);
          setSelectedAccountType(null);
        }}
        onSuccess={(accountData) => {
          Alert.alert(
            'Success', 
            `Bank account connected successfully!\n\nAccount: ${accountData.accountName}\nType: ${selectedAccountType}\nBalance: $${accountData.currentBalance?.toFixed(2) || '0.00'}`
          );
          setIsPlaidLinkModalOpen(false);
          setSelectedAccountType(null);
        }}
        accountType={selectedAccountType}
      />

      <SyncProgressModal
        visible={isSyncProgressModalOpen}
        onClose={() => setIsSyncProgressModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 15,
  },
  headerLeft: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  addButton: {
    borderWidth: 0,
  },
  headerButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filters: {
    padding: 20,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 8,
    minWidth: 140,
    gap: 8,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: '500',
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  expensesList: {
    flex: 1,
  },
  expensesListContent: {
    padding: 20,
  },
  monthGroup: {
    marginBottom: 24,
  },
  monthHeader: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  expenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 0,
    borderBottomWidth: 1,
    marginBottom: 0,
  },
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  expenseIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  expenseCategory: {
    fontSize: 13,
  },
  autoBadge: {
    fontWeight: '400',
  },
  expenseRight: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 16,
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  expenseActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 4,
  },
  loadMoreButton: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 10,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
    fontStyle: 'italic',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
});
