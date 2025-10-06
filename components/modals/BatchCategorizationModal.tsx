import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type BatchCategorizationModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  matchingTransactions: any[];
  category: string;
};

export default function BatchCategorizationModal({
  visible,
  onClose,
  onConfirm,
  matchingTransactions,
  category,
}: BatchCategorizationModalProps) {
  const { theme } = useTheme();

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
              Apply to Similar Transactions?
            </Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome name="times" size={24} color={theme.foreground} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <View style={[styles.infoBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
              <FontAwesome name="info-circle" size={20} color={theme.primary} />
              <Text style={[styles.infoText, { color: theme.foreground }]}>
                We found {matchingTransactions.length} similar transaction(s) with matching descriptions.
                Would you like to categorize them all as "{category}"?
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { color: theme.foreground }]}>
              Matching Transactions:
            </Text>

            <ScrollView style={styles.transactionList}>
              {matchingTransactions.map((transaction, index) => (
                <View
                  key={index}
                  style={[styles.transactionRow, { borderColor: theme.border }]}
                >
                  <View style={styles.transactionInfo}>
                    <Text style={[styles.transactionDescription, { color: theme.foreground }]}>
                      {transaction.description}
                    </Text>
                    <Text style={[styles.transactionDate, { color: theme.secondary }]}>
                      {transaction.date.toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={[styles.transactionAmount, { color: theme.foreground }]}>
                    ${transaction.amount.toFixed(2)}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.cancelButton, { borderColor: theme.border }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: theme.foreground }]}>
                No, Just This One
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmButton, { backgroundColor: theme.primary }]}
              onPress={onConfirm}
            >
              <Text style={styles.confirmButtonText}>Yes, Apply to All</Text>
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
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  modalBody: {
    padding: 20,
  },
  infoBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  transactionList: {
    maxHeight: 200,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '700',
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
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
