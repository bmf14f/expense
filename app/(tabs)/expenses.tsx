import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { mockExpenses, mockCategories } from '@/constants/mockData';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AddExpenseModal from '@/components/modals/AddExpenseModal';
import BatchCategorizationModal from '@/components/modals/BatchCategorizationModal';
import PlaidLinkModal from '@/components/modals/PlaidLinkModal';
import SyncProgressModal from '@/components/modals/SyncProgressModal';

export default function ExpensesPage() {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('This Month');
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [isBatchCategorizationModalOpen, setIsBatchCategorizationModalOpen] = useState(false);
  const [isPlaidLinkModalOpen, setIsPlaidLinkModalOpen] = useState(false);
  const [isSyncProgressModalOpen, setIsSyncProgressModalOpen] = useState(false);

  const filteredExpenses = mockExpenses.filter((expense) => {
    const matchesSearch = expense.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || expense.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const groupedExpenses = filteredExpenses.reduce((groups: any, expense) => {
    const monthYear = `${expense.date.toLocaleString('default', { month: 'long' })} ${expense.date.getFullYear()}`;
    if (!groups[monthYear]) {
      groups[monthYear] = [];
    }
    groups[monthYear].push(expense);
    return groups;
  }, {});

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity 
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={() => setIsAddExpenseModalOpen(true)}
        >
          <Text style={styles.buttonText}>+ Add Expense</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.button, { backgroundColor: theme.accent }]}
          onPress={() => setIsPlaidLinkModalOpen(true)}
        >
          <Text style={styles.buttonText}>Connect Bank</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={() => setIsSyncProgressModalOpen(true)}
        >
          <Text style={styles.buttonText}>Sync Transactions</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.filters, { backgroundColor: theme.card }]}>
        <View style={styles.searchRow}>
          <TextInput
            style={[styles.searchInput, { borderColor: theme.border, color: theme.foreground }]}
            placeholder="Search transactions..."
            placeholderTextColor={theme.secondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity 
            style={[styles.batchButton, { backgroundColor: theme.accent, borderColor: theme.border }]}
            onPress={() => setIsBatchCategorizationModalOpen(true)}
          >
            <FontAwesome name="tags" size={14} color="#fff" />
            <Text style={styles.batchButtonText}>Batch</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.filterRow}>
          <Text style={[styles.filterLabel, { color: theme.foreground }]}>Category:</Text>
          <View style={styles.categoryButtons}>
            <TouchableOpacity
              style={[
                styles.categoryButton,
                { borderColor: theme.border },
                selectedCategory === 'all' && { backgroundColor: theme.primary },
              ]}
              onPress={() => setSelectedCategory('all')}
            >
              <Text style={[styles.categoryButtonText, { color: selectedCategory === 'all' ? '#fff' : theme.foreground }]}>
                All
              </Text>
            </TouchableOpacity>
            {mockCategories.slice(0, 3).map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  { borderColor: theme.border },
                  selectedCategory === category.name && { backgroundColor: theme.primary },
                ]}
                onPress={() => setSelectedCategory(category.name)}
              >
                <Text style={[styles.categoryButtonText, { color: selectedCategory === category.name ? '#fff' : theme.foreground }]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.filterRow}>
          <Text style={[styles.filterLabel, { color: theme.foreground }]}>Period:</Text>
          <TouchableOpacity style={[styles.periodSelector, { borderColor: theme.border }]}>
            <Text style={[styles.periodText, { color: theme.foreground }]}>{selectedPeriod}</Text>
            <FontAwesome name="chevron-down" size={12} color={theme.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.expensesList} contentContainerStyle={styles.expensesListContent}>
        {Object.entries(groupedExpenses).map(([monthYear, expenses]: [string, any]) => (
          <View key={monthYear} style={styles.monthGroup}>
            <Text style={[styles.monthHeader, { color: theme.primary }]}>{monthYear}</Text>
            {expenses.map((expense: any) => (
              <View
                key={expense.id}
                style={[styles.expenseRow, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={styles.expenseLeft}>
                  <View style={styles.expenseIconContainer}>
                    <FontAwesome name="circle" size={12} color={theme.primary} />
                  </View>
                  <View style={styles.expenseInfo}>
                    <Text style={[styles.expenseDescription, { color: theme.foreground }]}>
                      {expense.description}
                    </Text>
                    <Text style={[styles.expenseCategory, { color: theme.secondary }]}>
                      {expense.category} • {expense.date.toLocaleDateString()}
                      {expense.isFromPlaid && (
                        <Text style={[styles.autoBadge, { color: theme.primary }]}> • Auto-imported</Text>
                      )}
                    </Text>
                  </View>
                </View>
                <View style={styles.expenseRight}>
                  <Text style={[styles.expenseAmount, { color: theme.foreground }]}>
                    ${expense.amount.toFixed(2)}
                  </Text>
                  <View style={styles.expenseActions}>
                    <TouchableOpacity>
                      <FontAwesome name="edit" size={16} color={theme.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity>
                      <FontAwesome name="trash" size={16} color="hsl(0, 70%, 50%)" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ))}
        {filteredExpenses.length > 10 && (
          <TouchableOpacity style={[styles.loadMoreButton, { borderColor: theme.border }]}>
            <Text style={[styles.loadMoreText, { color: theme.primary }]}>Load More</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <AddExpenseModal
        visible={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        onSave={(expense) => {
          Alert.alert('Success', 'Expense added successfully!');
          setIsAddExpenseModalOpen(false);
        }}
      />

      <BatchCategorizationModal
        visible={isBatchCategorizationModalOpen}
        onClose={() => setIsBatchCategorizationModalOpen(false)}
        onApply={() => {
          Alert.alert('Success', 'Categories updated successfully!');
          setIsBatchCategorizationModalOpen(false);
        }}
      />

      <PlaidLinkModal
        visible={isPlaidLinkModalOpen}
        onClose={() => setIsPlaidLinkModalOpen(false)}
        onSuccess={() => {
          Alert.alert('Success', 'Bank account connected successfully!');
          setIsPlaidLinkModalOpen(false);
        }}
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
    padding: 15,
    gap: 10,
    borderBottomWidth: 1,
  },
  button: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 12,
  },
  filters: {
    padding: 15,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  batchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  batchButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  filterRow: {
    marginBottom: 15,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  categoryButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  periodSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  periodText: {
    fontSize: 14,
    fontWeight: '600',
  },
  expensesList: {
    flex: 1,
  },
  expensesListContent: {
    padding: 15,
  },
  monthGroup: {
    marginBottom: 20,
  },
  monthHeader: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  expenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  expenseIconContainer: {
    marginRight: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  expenseCategory: {
    fontSize: 12,
  },
  autoBadge: {
    fontWeight: '600',
  },
  expenseRight: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  expenseActions: {
    flexDirection: 'row',
    gap: 12,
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
});
