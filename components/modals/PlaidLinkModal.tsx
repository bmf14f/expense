
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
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
  const [step, setStep] = useState<'connecting' | 'success' | 'error'>('connecting');
  const [isLoadingToken, setIsLoadingToken] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (visible && accountType) {
      initiateePlaidLink();
    }
  }, [visible, accountType]);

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

  const initiateePlaidLink = async () => {
    setStep('connecting');
    setIsLoadingToken(true);

    try {
      // In a real implementation, this would call your backend to create a link_token
      // For now, we'll simulate the Plaid Link flow
      const accountTypeInfo = getAccountTypeInfo();
      
      // Simulate opening Plaid Link in a web browser
      setTimeout(async () => {
        try {
          // This would be your Plaid Link URL in production
          const plaidLinkUrl = `https://cdn.plaid.com/link/v2/stable/link.html?key=your_public_key&product=${accountTypeInfo.products.join(',')}&env=sandbox`;
          
          // For demo purposes, we'll simulate a successful connection after a delay
          // In production, this would open the actual Plaid Link interface
          setTimeout(() => {
            setStep('success');
            setTimeout(() => {
              const mockData = {
                accountName: `Connected ${accountType === 'credit' ? 'Credit Card' : accountType === 'investment' ? 'Investment Account' : accountType === 'loan' ? 'Loan Account' : 'Bank Account'}`,
                accountType: accountType,
                mask: Math.floor(Math.random() * 9999).toString().padStart(4, '0'),
                currentBalance: accountType === 'investment' ? 45000.00 : accountType === 'loan' ? 15000.00 : 2500.00,
                availableBalance: accountType === 'credit' ? 5000.00 : undefined,
                transactions: (accountType === 'bank' || accountType === 'credit') ? [
                  { id: '1', description: 'Sample Transaction', amount: 50.00, date: new Date().toISOString() }
                ] : undefined,
                products: accountTypeInfo.products,
                plaid_account_id: `plaid_${Date.now()}`,
                institution_name: 'Connected Institution',
              };
              
              onSuccess(mockData);
              setStep('connecting');
            }, 2000);
          }, 2000);
        } catch (error) {
          console.error('Error opening Plaid Link:', error);
          setErrorMessage('Failed to open Plaid Link. Please try again.');
          setStep('error');
        }
      }, 1000);
    } catch (error) {
      console.error('Error initiating Plaid Link:', error);
      setErrorMessage('Failed to initialize Plaid Link. Please try again.');
      setStep('error');
    } finally {
      setIsLoadingToken(false);
    }
  };

  const handleRetry = () => {
    setErrorMessage('');
    initiateePlaidLink();
  };

  const handleClose = () => {
    setStep('connecting');
    setErrorMessage('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.foreground }]}>
              Connect with Plaid
            </Text>
            <TouchableOpacity onPress={handleClose}>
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

          {step === 'connecting' && (
            <View style={[styles.loadingContainer, { paddingVertical: 60 }]}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.foreground }]}>
                {isLoadingToken ? 'Initializing Plaid Link...' : 'Opening Plaid Link...'}
              </Text>
              <Text style={[styles.loadingSubtext, { color: theme.secondary }]}>
                You will be redirected to securely connect your account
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
                Processing your account information...
              </Text>
            </View>
          )}

          {step === 'error' && (
            <View style={[styles.loadingContainer, { paddingVertical: 60 }]}>
              <View style={[styles.errorIcon, { backgroundColor: 'hsl(0, 70%, 50%)' }]}>
                <FontAwesome name="exclamation" size={30} color="#fff" />
              </View>
              <Text style={[styles.loadingText, { color: theme.foreground }]}>
                Connection Failed
              </Text>
              <Text style={[styles.loadingSubtext, { color: theme.secondary }]}>
                {errorMessage}
              </Text>
              <TouchableOpacity 
                style={[styles.retryButton, { backgroundColor: theme.primary }]}
                onPress={handleRetry}
              >
                <Text style={styles.retryButtonText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={[styles.securityBadge, { backgroundColor: theme.background }]}>
            <FontAwesome name="lock" size={16} color={theme.primary} />
            <Text style={[styles.securityText, { color: theme.secondary }]}>
              Secured by Plaid. Your credentials are encrypted and never stored.
            </Text>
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
    textAlign: 'center',
  },
  loadingSubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  successIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
