
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Constants from 'expo-constants';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { AccountType } from './AccountTypeSelectionModal';

const getApiBaseUrl = (): string => {
  const extra = Constants.expoConfig?.extra ?? Constants.easConfig?.extra ?? Constants.manifest2?.extra ?? Constants.manifest?.extra;
  if (extra && extra.apiBaseUrl) {
    return extra.apiBaseUrl;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:5000';
};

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
  const [waitingForReturn, setWaitingForReturn] = useState(false);
  const [useMobileBrowser, setUseMobileBrowser] = useState(false);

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
    const apiBaseUrl = getApiBaseUrl();
    console.log('Using API base URL:', apiBaseUrl);
    
    try {
      const response = await fetch(`${apiBaseUrl}/api/create_link_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accountType }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to create link token:', response.status, errorData);
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      console.log('Link token created successfully');
      setLinkToken(data.link_token);
    } catch (error) {
      console.error('Error creating link token:', error);
      Alert.alert('Error', `Failed to initialize Plaid Link: ${error instanceof Error ? error.message : 'Unknown error'}`);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const openInMobileBrowser = () => {
    if (!linkToken) return;
    
    const apiBaseUrl = getApiBaseUrl();
    const redirectUri = `${apiBaseUrl}/plaid-return`;
    const plaidUrl = `https://cdn.plaid.com/link/v2/stable/link.html?link_token=${linkToken}&redirect_uri=${encodeURIComponent(redirectUri)}&is_mobile_app=true`;
    
    setWaitingForReturn(true);
    Linking.openURL(plaidUrl);
  };

  const handleWebViewMessage = async (event: any) => {
    const apiBaseUrl = getApiBaseUrl();
    
    try {
      const message = JSON.parse(event.nativeEvent.data);
      console.log('Received Plaid message:', message.type);
      
      if (message.type === 'success' && message.public_token) {
        setLoading(true);
        
        // Exchange public token for access token
        const exchangeResponse = await fetch(`${apiBaseUrl}/api/exchange_public_token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ public_token: message.public_token }),
        });

        if (!exchangeResponse.ok) {
          const errorData = await exchangeResponse.json().catch(() => ({}));
          console.error('Token exchange failed:', errorData);
          throw new Error(errorData.error || 'Failed to exchange token');
        }

        const exchangeData = await exchangeResponse.json();
        console.log('Token exchanged, fetching account data...');
        
        // Get account data
        const accountDataResponse = await fetch(`${apiBaseUrl}/api/get_account_data`, {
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
          const errorData = await accountDataResponse.json().catch(() => ({}));
          console.error('Failed to get account data:', errorData);
          throw new Error(errorData.error || 'Failed to get account data');
        }

        const accountData = await accountDataResponse.json();
        console.log('Account data received successfully');
        onSuccess(accountData);
        
      } else if (message.type === 'exit') {
        console.log('User exited Plaid Link');
        onClose();
      } else if (message.type === 'error') {
        console.error('Plaid Link error:', message.error);
        Alert.alert('Plaid Error', message.error || 'An error occurred during the connection process');
        onClose();
      }
    } catch (error) {
      console.error('Error handling Plaid message:', error);
      Alert.alert('Error', `Failed to connect account: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
          ) : waitingForReturn ? (
            <View style={styles.loadingContainer}>
              <FontAwesome name="safari" size={60} color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.foreground }]}>
                Complete the connection in your browser
              </Text>
              <Text style={[styles.subText, { color: theme.secondary }]}>
                Return to this app when finished
              </Text>
              <TouchableOpacity 
                style={[styles.cancelButton, { borderColor: theme.border }]}
                onPress={() => {
                  setWaitingForReturn(false);
                  onClose();
                }}
              >
                <Text style={[styles.cancelButtonText, { color: theme.foreground }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : linkToken ? (
            <View style={styles.optionsContainer}>
              {Platform.OS !== 'web' && (
                <>
                  <TouchableOpacity 
                    style={[styles.optionButton, { backgroundColor: theme.primary }]}
                    onPress={openInMobileBrowser}
                  >
                    <FontAwesome name="safari" size={20} color="#fff" style={styles.optionIcon} />
                    <Text style={styles.optionButtonText}>Open in Browser</Text>
                  </TouchableOpacity>
                  
                  <Text style={[styles.orText, { color: theme.secondary }]}>or</Text>
                </>
              )}
              
              <TouchableOpacity 
                style={[styles.optionButton, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
                onPress={() => setUseMobileBrowser(false)}
              >
                <FontAwesome name="mobile" size={20} color={theme.primary} style={styles.optionIcon} />
                <Text style={[styles.optionButtonText, { color: theme.primary }]}>Use In-App Browser</Text>
              </TouchableOpacity>
              
              {!useMobileBrowser && (
                <View style={styles.webViewContainer}>
                  <WebView
                    source={{ html: plaidLinkHtml }}
                    onMessage={handleWebViewMessage}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    style={styles.webView}
                  />
                </View>
              )}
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
  optionsContainer: {
    flex: 1,
    padding: 20,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  optionIcon: {
    marginRight: 12,
  },
  optionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  orText: {
    textAlign: 'center',
    fontSize: 14,
    marginVertical: 8,
  },
  subText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  cancelButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
