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

export type AccountType = 'bank' | 'investment' | 'loan' | 'credit';

type AccountTypeSelectionModalProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (type: AccountType) => void;
};

export default function AccountTypeSelectionModal({ 
  visible, 
  onClose, 
  onSelect 
}: AccountTypeSelectionModalProps) {
  const { theme } = useTheme();

  const accountTypes = [
    {
      type: 'bank' as AccountType,
      title: 'Bank Account',
      description: 'Get balances and transactions',
      icon: 'bank' as const,
      color: '#3498DB',
    },
    {
      type: 'investment' as AccountType,
      title: 'Investment Account',
      description: 'Get account balances',
      icon: 'line-chart' as const,
      color: '#2ECC71',
    },
    {
      type: 'loan' as AccountType,
      title: 'Loan Account',
      description: 'Get account balances',
      icon: 'money' as const,
      color: '#E67E22',
    },
    {
      type: 'credit' as AccountType,
      title: 'Credit Card',
      description: 'Get transactions and balance',
      icon: 'credit-card' as const,
      color: '#9B59B6',
    },
  ];

  const handleSelect = (type: AccountType) => {
    onSelect(type);
    onClose();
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
              Select Account Type
            </Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome name="times" size={24} color={theme.foreground} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Text style={[styles.subtitle, { color: theme.secondary }]}>
              Choose the type of account you want to connect
            </Text>
            <ScrollView style={styles.accountList}>
              {accountTypes.map((account) => (
                <TouchableOpacity
                  key={account.type}
                  style={[styles.accountItem, { borderColor: theme.border }]}
                  onPress={() => handleSelect(account.type)}
                >
                  <View style={[styles.iconContainer, { backgroundColor: account.color }]}>
                    <FontAwesome name={account.icon} size={24} color="#fff" />
                  </View>
                  <View style={styles.accountInfo}>
                    <Text style={[styles.accountTitle, { color: theme.foreground }]}>
                      {account.title}
                    </Text>
                    <Text style={[styles.accountDescription, { color: theme.secondary }]}>
                      {account.description}
                    </Text>
                  </View>
                  <FontAwesome name="chevron-right" size={16} color={theme.secondary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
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
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  accountList: {
    maxHeight: 400,
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
  },
  accountTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountDescription: {
    fontSize: 13,
  },
});
