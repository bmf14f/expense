import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { mockUser, mockExpenses, mockPendingTransactions, mockCategories, calculateCategoryBreakdown } from '@/constants/mockData';
import { PieChart } from 'react-native-chart-kit';
import AddExpenseModal from '@/components/modals/AddExpenseModal';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function Dashboard() {
  const { theme } = useTheme();
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [pendingTransactions, setPendingTransactions] = useState(mockPendingTransactions);
  const [selectedCategories, setSelectedCategories] = useState<{[key: string]: string}>({});
  const [showCategoryDropdown, setShowCategoryDropdown] = useState<{[key: string]: boolean}>({});
  const [showOptionsMenu, setShowOptionsMenu] = useState<{[key: string]: boolean}>({});

  const totalSpent = mockExpenses.reduce((sum, expense) => 
    !expense.excludeFromBudget ? sum + expense.amount : sum, 0
  );
  const remaining = mockUser.monthlyIncome - totalSpent;
  const budgetUsed = (totalSpent / mockUser.monthlyIncome) * 100;

  const categoryBreakdown = calculateCategoryBreakdown(mockExpenses);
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

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.welcomeText, { color: theme.foreground }]}>
          Welcome back, {mockUser.firstName}!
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
                    ${transaction.amount.toFixed(2)} • {new Date().toLocaleDateString()}
                  </Text>
                </View>
              </View>
              
              <View style={styles.transactionRight}>
                <TouchableOpacity 
                  style={[styles.categoryDropdownButton, { borderColor: theme.border, backgroundColor: theme.background }]}
                  onPress={() => setShowCategoryDropdown(prev => ({ ...prev, [transaction.id]: !prev[transaction.id] }))}
                >
                  <Text style={[styles.categoryDropdownText, { color: theme.foreground }]}>
                    {selectedCategories[transaction.id] || 'Select category'}
                  </Text>
                  <FontAwesome name="chevron-down" size={12} color={theme.foreground} />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.iconButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    const category = selectedCategories[transaction.id] || transaction.suggestedCategory;
                    Alert.alert('Success', `Transaction approved with category: ${category}`);
                    setPendingTransactions(prev => prev.filter(t => t.id !== transaction.id));
                  }}
                >
                  <FontAwesome name="check" size={16} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.iconButton, { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border }]}
                  onPress={() => {
                    Alert.alert('Confirm', 'Are you sure you want to delete this transaction?', [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Delete', 
                        style: 'destructive',
                        onPress: () => setPendingTransactions(prev => prev.filter(t => t.id !== transaction.id))
                      }
                    ]);
                  }}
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
                  {mockCategories.map((category) => (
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
                      Alert.alert('Success', 'Transaction marked as income');
                      setPendingTransactions(prev => prev.filter(t => t.id !== transaction.id));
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
                      Alert.alert('Success', 'Transaction excluded from budget');
                      setPendingTransactions(prev => prev.filter(t => t.id !== transaction.id));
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
            ${mockUser.monthlyIncome.toFixed(2)}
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
            ${totalSpent.toFixed(2)} of ${mockUser.monthlyIncome.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Recent Transactions</Text>
        {mockExpenses.slice(0, 5).map((expense) => (
          <View key={expense.id} style={styles.transactionRow}>
            <View style={styles.transactionLeft}>
              <Text style={[styles.transactionDescription, { color: theme.foreground }]}>
                {expense.description}
              </Text>
              <Text style={[styles.transactionDate, { color: theme.secondary }]}>
                {expense.category} • {expense.date.toLocaleDateString()}
              </Text>
            </View>
            <Text style={[styles.transactionAmount, { color: theme.foreground }]}>
              ${expense.amount.toFixed(2)}
            </Text>
          </View>
        ))}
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
        onSave={(expense) => {
          Alert.alert('Success', 'Expense added successfully!');
          setIsAddExpenseModalOpen(false);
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
  transactionLeft: {
    flex: 1,
    marginBottom: 12,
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
});
