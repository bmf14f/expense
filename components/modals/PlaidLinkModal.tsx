import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { AccountType } from './AccountTypeSelectionModal';
import { useAuth } from '@/contexts/AuthContext';
import {
  create,
  open,
  LinkSuccess,
  LinkExit,
  LinkIOSPresentationStyle,
} from 'react-native-plaid-link-sdk';

type PlaidLinkModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: (accountData: any) => void;
  accountType: AccountType | null;
};

const getBackendUrl = () => {
  const replitDomain = process.env.EXPO_PUBLIC_REPLIT_DOMAINS || process.env.REPLIT_DOMAINS;
  
  if (replitDomain) {
    return `https://${replitDomain.replace(/^https?:\/\//, '')}`.replace(':5000', ':3000');
  }
  
  if (Platform.OS === 'web') {
    return 'http://localhost:3000';
  }
  
  return 'http://10.0.2.2:3000';
};

const API_URL = getBackendUrl();

export default function PlaidLinkModal({ 
  visible, 
  onClose, 
  onSuccess,
  accountType 
}: PlaidLinkModalProps) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'initializing' | 'ready' | 'connecting' | 'success' | 'error'>('initializing');

  const getAccountTypeInfo = () => {
    switch (accountType) {
      case 'bank':
        return {
          title: 'Bank Account',
          description: 'Will retrieve balances and transactions',
          displayName: 'Bank Account',
        };
      case 'investment':
        return {
          title: 'Investment Account',
          description: 'Will retrieve account balances',
          displayName: 'Investment Account',
        };
      case 'loan':
        return {
          title: 'Loan Account',
          description: 'Will retrieve account balances',
          displayName: 'Loan Account',
        };
      case 'credit':
        return {
          title: 'Credit Card',
          description: 'Will retrieve transactions and balance',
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

  const initializePlaidLink = async () => {
    if (!user || !accountType) return;
    
    setIsLoading(true);
    setError(null);
    setStatus('initializing');

    try {
      const accountTypeInfo = getAccountTypeInfo();
      
      const response = await fetch(`${API_URL}/api/create_link_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          accountType: accountTypeInfo.displayName,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create link token: ${response.statusText}`);
      }

      const data = await response.json();
      const linkToken = data.link_token;

      create({
        token: linkToken,
        noLoadingState: false,
      });

      setStatus('ready');
      setIsLoading(false);
      
      open({
        onSuccess: async (success: LinkSuccess) => {
          setStatus('connecting');
          await handlePlaidSuccess(success.publicToken, success.metadata);
        },
        onExit: (linkExit: LinkExit) => {
          handlePlaidExit(linkExit.error, linkExit.metadata);
        },
        iOSPresentationStyle: LinkIOSPresentationStyle.MODAL,
      });
      
    } catch (error: any) {
      console.error('Error initializing Plaid Link:', error);
      setError(error.message || 'Failed to initialize Plaid Link. Please try again.');
      setStatus('error');
      setIsLoading(false);
    }
  };

  const handlePlaidSuccess = async (publicToken: string, metadata: any) => {
    try {
      const exchangeResponse = await fetch(`${API_URL}/api/exchange_public_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          publicToken: publicToken,
        }),
      });

      if (!exchangeResponse.ok) {
        throw new Error('Failed to exchange token');
      }

      const { accessToken, itemId } = await exchangeResponse.json();

      let accountData: any = {
        accountType: accountType,
        institution: metadata.institution?.name || 'Unknown',
        itemId: itemId,
        accessToken: accessToken,
      };

      if (accountType === 'bank' || accountType === 'investment' || accountType === 'loan' || accountType === 'credit') {
        const balanceResponse = await fetch(`${API_URL}/api/get_balances`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            accessToken: accessToken,
          }),
        });

        if (balanceResponse.ok) {
          const balanceData = await balanceResponse.json();
          const account = balanceData.accounts[0];
          
          accountData = {
            ...accountData,
            accountName: account.name,
            mask: account.mask,
            currentBalance: account.balances.current,
            availableBalance: account.balances.available,
            accountId: account.account_id,
          };
        }
      }

      if (accountType === 'bank' || accountType === 'credit') {
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const transactionsResponse = await fetch(`${API_URL}/api/get_transactions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            accessToken: accessToken,
            startDate: startDate,
            endDate: endDate,
          }),
        });

        if (transactionsResponse.ok) {
          const transactionData = await transactionsResponse.json();
          accountData.transactions = transactionData.transactions;
        }
      }

      setStatus('success');
      onSuccess(accountData);
      handleClose();
      
    } catch (error: any) {
      console.error('Error processing Plaid success:', error);
      setError('Failed to complete account connection. Please try again.');
      setStatus('error');
    }
  };

  const handlePlaidExit = (err: any, metadata: any) => {
    console.log('Plaid Link exit:', err, metadata);
    if (err != null) {
      setError(`Connection failed: ${err.display_message || err.error_message}`);
      setStatus('error');
    } else {
      handleClose();
    }
  };

  useEffect(() => {
    if (visible && accountType) {
      initializePlaidLink();
    }
  }, [visible, accountType]);

  const handleClose = () => {
    setError(null);
    setStatus('initializing');
    setIsLoading(false);
    onClose();
  };

  const handleRetry = () => {
    setError(null);
    initializePlaidLink();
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

          <View style={[styles.contentContainer, { paddingVertical: 60 }]}>
            {isLoading && status === 'initializing' && (
              <>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Initializing Plaid Link...
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  Please wait while we set up the connection
                </Text>
              </>
            )}

            {status === 'ready' && (
              <>
                <View style={[styles.readyIcon, { backgroundColor: theme.primary }]}>
                  <FontAwesome name="link" size={30} color="#fff" />
                </View>
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Opening Plaid Link
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  Please complete the connection in the Plaid window
                </Text>
              </>
            )}

            {status === 'connecting' && (
              <>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Connecting Account...
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  Retrieving your account information
                </Text>
              </>
            )}

            {status === 'success' && (
              <>
                <View style={[styles.readyIcon, { backgroundColor: 'hsl(142, 76%, 36%)' }]}>
                  <FontAwesome name="check" size={30} color="#fff" />
                </View>
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Connected Successfully!
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  Your account has been linked
                </Text>
              </>
            )}

            {status === 'error' && error && (
              <>
                <View style={[styles.errorIcon, { backgroundColor: 'hsl(0, 70%, 50%)' }]}>
                  <FontAwesome name="exclamation" size={30} color="#fff" />
                </View>
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Connection Failed
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  {error}
                </Text>
                <TouchableOpacity 
                  style={[styles.retryButton, { backgroundColor: theme.primary }]}
                  onPress={handleRetry}
                >
                  <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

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
  contentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  statusSubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  readyIcon: {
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
});
