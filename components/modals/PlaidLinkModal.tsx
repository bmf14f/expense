
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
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
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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

  useEffect(() => {
    if (visible && accountType) {
      createLinkToken();
    }
  }, [visible, accountType]);

  const createLinkToken = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev/api/create_link_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accountType }),
      });

      if (!response.ok) {
        throw new Error('Failed to create link token');
      }

      const data = await response.json();
      setLinkToken(data.link_token);
    } catch (error) {
      console.error('Error creating link token:', error);
      Alert.alert('Error', 'Failed to initialize Plaid Link. Please try again.');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleWebViewMessage = async (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      if (message.type === 'success' && message.public_token) {
        setLoading(true);
        
        // Exchange public token for access token
        const exchangeResponse = await fetch('https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev/api/exchange_public_token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ public_token: message.public_token }),
        });

        if (!exchangeResponse.ok) {
          throw new Error('Failed to exchange token');
        }

        const exchangeData = await exchangeResponse.json();
        
        // Get account data
        const accountDataResponse = await fetch('https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev/api/get_account_data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            item_id: exchangeData.item_id,
            account_type: accountType 
          }),
        });

        if (!accountDataResponse.ok) {
          throw new Error('Failed to get account data');
        }

        const accountData = await accountDataResponse.json();
        onSuccess(accountData);
        
      } else if (message.type === 'exit') {
        onClose();
      } else if (message.type === 'error') {
        Alert.alert('Plaid Error', message.error || 'An error occurred during the connection process');
        onClose();
      }
    } catch (error) {
      console.error('Error handling Plaid message:', error);
      Alert.alert('Error', 'Failed to connect account. Please try again.');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const plaidLinkHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"></script>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background: #f8f9fa;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
          }
          .container {
            text-align: center;
            max-width: 400px;
          }
          .button {
            background: #0066cc;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            width: 100%;
            margin-top: 20px;
          }
          .button:hover {
            background: #0052a3;
          }
          .loading {
            color: #666;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Connect Your ${getAccountTypeInfo().displayName}</h2>
          <p class="loading">Initializing Plaid Link...</p>
          <button id="link-button" class="button" style="display: none;">Continue to ${getAccountTypeInfo().displayName}</button>
        </div>
        
        <script>
          const linkButton = document.getElementById('link-button');
          const loadingText = document.querySelector('.loading');
          
          const handler = Plaid.create({
            token: '${linkToken}',
            onSuccess: (public_token, metadata) => {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'success',
                public_token: public_token,
                metadata: metadata
              }));
            },
            onExit: (err, metadata) => {
              if (err) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'error',
                  error: err.error_message || 'Connection failed'
                }));
              } else {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'exit'
                }));
              }
            },
            onEvent: (eventName, metadata) => {
              console.log('Plaid event:', eventName, metadata);
            }
          });
          
          // Show the button once Plaid is ready
          setTimeout(() => {
            loadingText.style.display = 'none';
            linkButton.style.display = 'block';
            linkButton.onclick = () => handler.open();
          }, 1000);
        </script>
      </body>
    </html>
  `;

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

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.secondary }]}>
                {linkToken ? 'Connecting account...' : 'Initializing Plaid Link...'}
              </Text>
            </View>
          ) : linkToken ? (
            <View style={styles.webViewContainer}>
              <WebView
                source={{ html: plaidLinkHtml }}
                onMessage={handleWebViewMessage}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                style={styles.webView}
              />
            </View>
          ) : (
            <View style={styles.errorContainer}>
              <FontAwesome name="exclamation-triangle" size={40} color="#f44336" />
              <Text style={[styles.errorText, { color: theme.foreground }]}>
                Unable to load Plaid Link
              </Text>
              <TouchableOpacity 
                style={[styles.retryButton, { backgroundColor: theme.primary }]}
                onPress={createLinkToken}
              >
                <Text style={styles.retryButtonText}>Try Again</Text>
              </TouchableOpacity>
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
    height: '80%',
    borderRadius: 16,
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
  webViewContainer: {
    flex: 1,
    margin: 20,
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  retryButton: {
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
