import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { AccountType } from './AccountTypeSelectionModal';
import * as WebBrowser from 'expo-web-browser';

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
  const [step, setStep] = useState<'select' | 'connecting' | 'success'>('select');
  const [isLoadingToken, setIsLoadingToken] = useState(false);

  const mockBanks = [
    { id: '1', name: 'Chase', icon: 'bank' as const },
    { id: '2', name: 'Bank of America', icon: 'bank' as const },
    { id: '3', name: 'Wells Fargo', icon: 'bank' as const },
    { id: '4', name: 'Capital One', icon: 'credit-card' as const },
    { id: '5', name: 'American Express', icon: 'credit-card' as const },
  ];

  const getAccountTypeInfo = () => {
    switch (accountType) {
      case 'bank':
        return {
          title: 'Bank Account',
          description: 'Will retrieve balances and transactions',
          products: ['auth', 'transactions'],
        };
      case 'investment':
        return {
          title: 'Investment Account',
          description: 'Will retrieve account balances',
          products: ['investments'],
        };
      case 'loan':
        return {
          title: 'Loan Account',
          description: 'Will retrieve account balances',
          products: ['liabilities'],
        };
      case 'credit':
        return {
          title: 'Credit Card',
          description: 'Will retrieve transactions and balance',
          products: ['transactions'],
        };
      default:
        return {
          title: 'Account',
          description: 'Connect your account',
          products: ['transactions'],
        };
    }
  };

  const handleBankSelect = async (bank: any) => {
    setStep('connecting');
    
    try {
      const accountTypeInfo = getAccountTypeInfo();
      
      setTimeout(() => {
        setStep('success');
        setTimeout(() => {
          const mockData = {
            accountName: `${bank.name} ${accountType === 'credit' ? 'Credit Card' : accountType === 'investment' ? 'Investment' : accountType === 'loan' ? 'Loan' : 'Checking'}`,
            accountType: accountType,
            mask: '1234',
            currentBalance: accountType === 'investment' ? 45000.00 : accountType === 'loan' ? 15000.00 : 2500.00,
            availableBalance: accountType === 'credit' ? 5000.00 : undefined,
            transactions: (accountType === 'bank' || accountType === 'credit') ? [
              { id: '1', description: 'Sample Transaction', amount: 50.00, date: new Date().toISOString() }
            ] : undefined,
            products: accountTypeInfo.products,
          };
          
          onSuccess(mockData);
          setStep('select');
        }, 2000);
      }, 1500);
    } catch (error) {
      console.error('Error connecting to bank:', error);
      setStep('select');
    }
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
              Connect Bank Account
            </Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome name="times" size={24} color={theme.foreground} />
            </TouchableOpacity>
          </View>

          {step === 'select' && (
            <>
              <View style={styles.modalBody}>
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
                <Text style={[styles.subtitle, { color: theme.secondary }]}>
                  Select your bank to securely connect your account
                </Text>
                <ScrollView style={styles.bankList}>
                  {mockBanks.map((bank) => (
                    <TouchableOpacity
                      key={bank.id}
                      style={[styles.bankItem, { borderColor: theme.border }]}
                      onPress={() => handleBankSelect(bank)}
                    >
                      <FontAwesome name={bank.icon} size={24} color={theme.primary} />
                      <Text style={[styles.bankName, { color: theme.foreground }]}>
                        {bank.name}
                      </Text>
                      <FontAwesome name="chevron-right" size={16} color={theme.secondary} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={[styles.securityBadge, { backgroundColor: theme.background }]}>
                <FontAwesome name="lock" size={16} color={theme.primary} />
                <Text style={[styles.securityText, { color: theme.secondary }]}>
                  Secured by Plaid. Your credentials are encrypted and never stored.
                </Text>
              </View>
            </>
          )}

          {step === 'connecting' && (
            <View style={[styles.loadingContainer, { paddingVertical: 60 }]}>
              <FontAwesome name="refresh" size={40} color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.foreground }]}>
                Connecting to your bank...
              </Text>
              <Text style={[styles.loadingSubtext, { color: theme.secondary }]}>
                This may take a few moments
              </Text>
            </View>
          )}

          {step === 'success' && (
            <View style={[styles.loadingContainer, { paddingVertical: 60 }]}>
              <View style={[styles.successIcon, { backgroundColor: theme.primary }]}>
                <FontAwesome name="check" size={30} color="#fff" />
              </View>
              <Text style={[styles.loadingText, { color: theme.foreground }]}>
                Successfully Connected!
              </Text>
              <Text style={[styles.loadingSubtext, { color: theme.secondary }]}>
                Importing your transactions...
              </Text>
            </View>
          )}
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
  accountTypeInfo: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  accountTypeTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountTypeDescription: {
    fontSize: 13,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  bankList: {
    maxHeight: 400,
  },
  bankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  bankName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
    justifyContent: 'center',
  },
  securityText: {
    fontSize: 12,
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
  },
  successIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
