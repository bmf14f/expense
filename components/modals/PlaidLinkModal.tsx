import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { AccountType } from './AccountTypeSelectionModal';

type PlaidLinkModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: (accountData: any) => void;
  accountType: AccountType | null;
};

export default function PlaidLinkModal({ 
  visible, 
  onClose, 
  onSuccess,
  accountType 
}: PlaidLinkModalProps) {
  const { theme } = useTheme();

  const getAccountTypeInfo = () => {
    switch (accountType) {
      case 'bank':
        return {
          title: 'Bank Account',
          description: 'Connect your bank account',
          displayName: 'Bank Account',
        };
      case 'investment':
        return {
          title: 'Investment Account',
          description: 'Connect your investment account',
          displayName: 'Investment Account',
        };
      case 'loan':
        return {
          title: 'Loan Account',
          description: 'Connect your loan account',
          displayName: 'Loan Account',
        };
      case 'credit':
        return {
          title: 'Credit Card',
          description: 'Connect your credit card',
          displayName: 'Credit Card',
        };
      default:
        return {
          title: 'Account',
          description: 'Connect your account',
          displayName: 'Account',
        };
    }
  };

  const handleConnect = () => {
    // Simulate successful connection
    const mockAccountData = {
      itemId: 'mock-item-id',
      accountType: getAccountTypeInfo().displayName,
      institution: 'Mock Bank',
      accountName: 'Mock Account',
      mask: '1234',
      currentBalance: 1000,
      availableBalance: 800,
      accountId: 'mock-account-id',
      transactions: [],
      holdings: [],
      securities: [],
      liabilities: null,
    };

    onSuccess(mockAccountData);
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
              Connect Account
            </Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome name="times" size={24} color={theme.foreground} />
            </TouchableOpacity>
          </View>

          {accountType && (
            <View style={[styles.accountTypeInfo, { backgroundColor: theme.background, borderColor: theme.border }]}>
              <Text style={[styles.accountTypeTitle, { color: theme.foreground }]}>
                {getAccountTypeInfo().title}
              </Text>
              <Text style={[styles.accountTypeDescription, { color: theme.secondary }]}>
                {getAccountTypeInfo().description}
              </Text>
            </View>
          )}

          <View style={styles.contentContainer}>
            <View style={[styles.infoIcon, { backgroundColor: theme.primary }]}>
              <FontAwesome name="info" size={30} color="#fff" />
            </View>
            <Text style={[styles.infoTitle, { color: theme.foreground }]}>
              Bank Integration Disabled
            </Text>
            <Text style={[styles.infoText, { color: theme.secondary }]}>
              Bank account integration has been removed. You can still manually track your expenses using the app.
            </Text>
            <TouchableOpacity 
              style={[styles.mockConnectButton, { backgroundColor: theme.primary }]}
              onPress={handleConnect}
            >
              <Text style={styles.mockConnectButtonText}>Continue Without Bank Connection</Text>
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
  accountTypeInfo: {
    padding: 12,
    margin: 20,
    borderRadius: 8,
    borderWidth: 1,
  },
  accountTypeTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountTypeDescription: {
    fontSize: 13,
  },
  contentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  infoIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  infoText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  mockConnectButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  mockConnectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});