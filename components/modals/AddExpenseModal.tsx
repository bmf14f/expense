import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { getCategories, Category } from '@/lib/database';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type AddExpenseModalProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (expense: any) => void;
  expense?: any;
};

export default function AddExpenseModal({ visible, onClose, onSave, expense }: AddExpenseModalProps) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [amount, setAmount] = useState(expense?.amount?.toString() || '');
  const [description, setDescription] = useState(expense?.description || '');
  const [category, setCategory] = useState(expense?.category || '');
  const [date, setDate] = useState(expense?.date || new Date());

  useEffect(() => {
    if (visible && user) {
      loadCategories();
      
      // Populate fields if editing an existing expense
      if (expense) {
        setAmount(expense.amount?.toString() || '');
        setDescription(expense.description || '');
        setDate(new Date(expense.date));
        
        // Find category name from categories
        const categoryName = categories.find(cat => cat.id === expense.category_id)?.name;
        if (categoryName) {
          setCategory(categoryName);
        }
      } else {
        // Reset form for new expense
        setAmount('');
        setDescription('');
        setDate(new Date());
        setCategory('');
      }
    }
  }, [visible, user, expense, categories]);

  const loadCategories = async () => {
    if (!user) return;
    try {
      const categoriesData = await getCategories(user.id);
      setCategories(categoriesData);
      if (categoriesData.length > 0 && !category) {
        setCategory(categoriesData[0].name);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const handleSave = () => {
    if (!amount || !description || !category) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount.');
      return;
    }

    onSave({
      id: expense?.id || Date.now().toString(),
      amount: parsedAmount,
      description,
      category,
      date,
      isFromPlaid: expense?.isFromPlaid || false,
      excludeFromBudget: expense?.exclude_from_budget || false,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.foreground }]}>
              {expense ? 'Edit Expense' : 'Add Expense'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome name="times" size={24} color={theme.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.foreground }]}>Amount</Text>
              <View style={styles.amountInput}>
                <Text style={[styles.currencySymbol, { color: theme.foreground }]}>$</Text>
                <TextInput
                  style={[styles.input, { borderColor: theme.border, color: theme.foreground }]}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={theme.secondary}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.foreground }]}>Description</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.foreground }]}
                value={description}
                onChangeText={setDescription}
                placeholder="Enter description"
                placeholderTextColor={theme.secondary}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.foreground }]}>Category</Text>
              <View style={styles.categorySelector}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryOption,
                      { borderColor: theme.border },
                      category === cat.name && { backgroundColor: cat.color },
                    ]}
                    onPress={() => setCategory(cat.name)}
                  >
                    <Text
                      style={[
                        styles.categoryOptionText,
                        { color: category === cat.name ? '#fff' : theme.foreground },
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.foreground }]}>Date</Text>
              <TouchableOpacity style={[styles.dateSelector, { borderColor: theme.border }]}>
                <Text style={[styles.dateText, { color: theme.foreground }]}>
                  {date.toLocaleDateString()}
                </Text>
                <FontAwesome name="calendar" size={16} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.cancelButton, { borderColor: theme.border }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: theme.foreground }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveButton, { backgroundColor: theme.primary }]}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalBody: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  categorySelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dateSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  dateText: {
    fontSize: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
