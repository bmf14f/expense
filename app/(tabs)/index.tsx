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
import { mockUser, mockExpenses, mockPendingTransactions, calculateCategoryBreakdown } from '@/constants/mockData';
import { PieChart } from 'react-native-chart-kit';
import AddExpenseModal from '@/components/modals/AddExpenseModal';

export default function Dashboard() {
  const { theme } = useTheme();
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [pendingTransactions, setPendingTransactions] = useState(mockPendingTransactions);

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
            <View key={transaction.id} style={styles.pendingTransaction}>
              <View style={styles.transactionInfo}>
                <Text style={[styles.transactionDescription, { color: theme.foreground }]}>
                  {transaction.description}
                </Text>
                <Text style={[styles.transactionAmount, { color: theme.foreground }]}>
                  ${transaction.amount.toFixed(2)}
                </Text>
              </View>
              <Text style={[styles.suggestedCategory, { color: theme.primary }]}>
                Suggested: {transaction.suggestedCategory}
              </Text>
              <View style={styles.transactionActions}>
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    Alert.alert('Success', 'Transaction approved and added to expenses');
                    setPendingTransactions(prev => prev.filter(t => t.id !== transaction.id));
                  }}
                >
                  <Text style={styles.actionButtonText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: theme.accent }]}
                  onPress={() => {
                    Alert.alert('Success', 'Transaction excluded from budget tracking');
                    setPendingTransactions(prev => prev.filter(t => t.id !== transaction.id));
                  }}
                >
                  <Text style={styles.actionButtonText}>Exclude</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: theme.border }]}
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
                  <Text style={[styles.actionButtonText, { color: theme.foreground }]}>Delete</Text>
                </TouchableOpacity>
              </View>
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
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 8,
    marginBottom: 10,
  },
  transactionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  suggestedCategory: {
    fontSize: 12,
    marginBottom: 10,
  },
  transactionActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
});
