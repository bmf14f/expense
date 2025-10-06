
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
import { useAuth } from '@/contexts/AuthContext';
import { usePlaidLink } from 'react-plaid-link';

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
  const { user } = useAuth();
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [isCreatingToken, setIsCreatingToken] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const createLinkToken = async () => {
    if (!user || !accountType) return;
    
    setIsCreatingToken(true);
    setError(null);

    try {
      const accountTypeInfo = getAccountTypeInfo();
      
      const response = await fetch('/api/plaid/create-link-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id,
          products: accountTypeInfo.products,
          account_type: accountType,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create link token: ${response.statusText}`);
      }

      const data = await response.json();
      setLinkToken(data.link_token);
      
    } catch (error) {
      console.error('Error creating link token:', error);
      setError('Failed to initialize Plaid Link. Please try again.');
    } finally {
      setIsCreatingToken(false);
    }
  };

  const onPlaidSuccess = async (public_token: string, metadata: any) => {
    try {
      const response = await fetch('/api/plaid/exchange-public-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          public_token: public_token,
          user_id: user?.id,
          metadata: metadata,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to exchange token: ${response.statusText}`);
      }

      const data = await response.json();
      
      onSuccess({
        accountName: data.account_name,
        accountType: accountType,
        mask: data.mask,
        currentBalance: data.current_balance,
        availableBalance: data.available_balance,
        plaid_account_id: data.plaid_account_id,
        institution_name: data.institution_name,
        access_token: data.access_token,
      });

    } catch (error) {
      console.error('Error exchanging public token:', error);
      setError('Failed to complete account connection. Please try again.');
    }
  };

  const onPlaidExit = (err: any, metadata: any) => {
    console.log('Plaid Link exit:', err, metadata);
    if (err != null) {
      setError(`Connection failed: ${err.display_message || err.error_message}`);
    }
  };

  const config = {
    token: linkToken,
    onSuccess: onPlaidSuccess,
    onExit: onPlaidExit,
  };

  const { open, ready } = usePlaidLink(config);

  useEffect(() => {
    if (visible && accountType && !linkToken) {
      createLinkToken();
    }
  }, [visible, accountType]);

  useEffect(() => {
    if (ready && linkToken) {
      open();
    }
  }, [ready, linkToken, open]);

  const handleClose = () => {
    setLinkToken(null);
    setError(null);
    onClose();
  };

  const handleRetry = () => {
    setError(null);
    setLinkToken(null);
    createLinkToken();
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
            {isCreatingToken && (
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

            {linkToken && !ready && (
              <>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Loading Plaid Link...
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  Preparing secure connection interface
                </Text>
              </>
            )}

            {ready && linkToken && (
              <>
                <View style={[styles.readyIcon, { backgroundColor: theme.primary }]}>
                  <FontAwesome name="link" size={30} color="#fff" />
                </View>
                <Text style={[styles.statusText, { color: theme.foreground }]}>
                  Ready to Connect
                </Text>
                <Text style={[styles.statusSubtext, { color: theme.secondary }]}>
                  Plaid Link will open automatically
                </Text>
              </>
            )}

            {error && (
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
