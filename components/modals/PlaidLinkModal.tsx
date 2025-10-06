import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';

// Only import Plaid SDK on native platforms
let PlaidLink: any, LinkSuccess: any, LinkExit: any, LinkLogLevel: any;
if (Platform.OS !== 'web') {
  try {
    const plaidModule = require('react-native-plaid-link-sdk');
    PlaidLink = plaidModule.PlaidLink;
    LinkSuccess = plaidModule.LinkSuccess;
    LinkExit = plaidModule.LinkExit;
    LinkLogLevel = plaidModule.LinkLogLevel;
  } catch (e) {
    console.warn('Plaid SDK not available:', e);
  }
}

type PlaidLinkModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: (publicToken: string, metadata: any) => void;
  userId: string;
  accountType?: string;
};

export default function PlaidLinkModal({ visible, onClose, onSuccess, userId, accountType }: PlaidLinkModalProps) {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  
  // Always use the combined server URL (port 5000) where Plaid API endpoints are hosted
  // The Combined Server handles both serving the web app and providing API endpoints
  const serverUrl = 'https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev';

  // Fetch link token when modal opens
  useEffect(() => {
    if (visible && !linkToken) {
      console.log('Fetching link token for user:', userId);
      fetchLinkToken();
    }
  }, [visible, userId, accountType]);

  const fetchLinkToken = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log(`Making request to: ${serverUrl}/api/plaid/link_token`);
      const response = await fetch(`${serverUrl}/api/plaid/link_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, accountType: accountType || null }),
      });
      
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);
      
      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server returned invalid response. Please try again.');
      }
      
      const data = await response.json();
      if (response.ok && data.link_token) {
        setLinkToken(data.link_token);
      } else {
        throw new Error(data.error || 'Failed to create link token');
      }
    } catch (err: any) {
      console.error('Error fetching link token:', err);
      setError(err.message || 'Failed to initialize Plaid connection');
    } finally {
      setLoading(false);
    }
  };

  const handleLinkSuccess = async (success: LinkSuccess) => {
    console.log('Plaid Link Success:', success);
    setLoading(true);
    
    try {
      // Exchange token and save to database immediately
      const response = await fetch(`${serverUrl}/api/plaid/exchange_public_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          publicToken: success.publicToken,
          userId: userId
        })
      });

      const data = await response.json();

      if (response.ok) {
        console.log('Account successfully saved:', data);
        onSuccess(success.publicToken, success.metadata);
      } else {
        throw new Error(data.error || 'Failed to save account');
      }
    } catch (error) {
      console.error('Error saving account:', error);
      setError(error.message || 'Failed to save account');
    } finally {
      setLoading(false);
      onClose();
    }
  };

  const handleLinkExit = (exit: any) => {
    console.log('Plaid Link Exit:', exit);
    if (exit?.error) {
      const errorMsg = exit.error.error_message || 'Connection failed';
      setError(errorMsg);
      Alert.alert('Connection Error', errorMsg);
    }
    onClose();
  };

  // Web-specific Plaid Link handler
  const handleWebPlaidLink = () => {
    if (Platform.OS === 'web') {
      // Open Plaid Link in a popup window for web
      const plaidUrl = `${serverUrl}/api/plaid/link?userId=${userId}&accountType=${accountType || ''}`;
      const popup = window.open(plaidUrl, 'plaid-link', 'width=600,height=700,scrollbars=yes,resizable=yes');
      
      // Listen for messages from the popup
      const messageListener = (event: MessageEvent) => {
        if (event.origin !== serverUrl) return;
        
        if (event.data.type === 'SUCCESS') {
          popup?.close();
          window.removeEventListener('message', messageListener);
          onSuccess(event.data.publicToken, event.data.metadata);
        } else if (event.data.type === 'ERROR') {
          popup?.close();
          window.removeEventListener('message', messageListener);
          setError(event.data.error);
          Alert.alert('Connection Error', event.data.error);
        } else if (event.data.type === 'EXIT') {
          popup?.close();
          window.removeEventListener('message', messageListener);
          onClose();
        }
      };
      
      window.addEventListener('message', messageListener);
      
      // Check if popup was closed manually
      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageListener);
          onClose();
        }
      }, 1000);
    }
  };

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setLinkToken(null);
      setError(null);
      setLoading(false);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.foreground }]}>
            Connect Your Bank Account
          </Text>
          <TouchableOpacity onPress={onClose}>
            <FontAwesome name="times" size={24} color={theme.foreground} />
          </TouchableOpacity>
        </View>
        <View style={styles.contentContainer}>
          <View style={styles.iconContainer}>
            <FontAwesome name="bank" size={64} color={theme.primary} />
          </View>
          <Text style={[styles.description, { color: theme.foreground }]}>
            Securely connect your bank account using Plaid to automatically sync your transactions.
          </Text>
          <Text style={[styles.securityNote, { color: theme.secondary }]}>
            🔒 Bank-level security • We never store your banking credentials
          </Text>
          {error && (
            <View style={styles.errorContainer}>
              <FontAwesome name="exclamation-triangle" size={24} color="hsl(0, 70%, 50%)" />
              <Text style={[styles.errorText, { color: 'hsl(0, 70%, 50%)' }]}>
                {error}
              </Text>
            </View>
          )}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.foreground }]}>
                Preparing secure connection...
              </Text>
            </View>
          ) : linkToken ? (
            Platform.OS === 'web' ? (
              // Web implementation - use popup
              <TouchableOpacity
                style={[styles.connectButton, { backgroundColor: theme.primary }]}
                onPress={() => {
                  console.log('Opening Plaid Link (Web)');
                  handleWebPlaidLink();
                }}
              >
                <FontAwesome name="bank" size={16} color="#fff" />
                <Text style={styles.connectButtonText}>Connect Bank Account</Text>
              </TouchableOpacity>
            ) : (
              // Native implementation - use PlaidLink component
              PlaidLink ? (
                <PlaidLink
                  tokenConfig={{
                    token: linkToken,
                    logLevel: LinkLogLevel?.ERROR,
                    noLoadingState: false,
                  }}
                  options={{
                    displayName: 'Your App Name',
                  }}
                  onSuccess={handleLinkSuccess}
                  onExit={handleLinkExit}
                  presentationStyle="MODAL"
                >
                  {({ open }: any) => (
                    <TouchableOpacity
                      style={[styles.connectButton, { backgroundColor: theme.primary }]}
                      onPress={() => {
                        console.log('Opening Plaid Link (Native)');
                        open();
                      }}
                    >
                      <FontAwesome name="bank" size={16} color="#fff" />
                      <Text style={styles.connectButtonText}>Connect Bank Account</Text>
                    </TouchableOpacity>
                  )}
                </PlaidLink>
              ) : (
                <TouchableOpacity
                  style={[styles.retryButton, { backgroundColor: theme.secondary }]}
                  onPress={() => setError('Plaid SDK not available on this platform')}
                >
                  <FontAwesome name="exclamation-triangle" size={16} color="#fff" />
                  <Text style={styles.connectButtonText}>Platform Not Supported</Text>
                </TouchableOpacity>
              )
            )
          ) : (
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: theme.secondary }]}
              onPress={fetchLinkToken}
            >
              <FontAwesome name="refresh" size={16} color="#fff" />
              <Text style={styles.connectButtonText}>Retry Connection</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.cancelButton, { borderColor: theme.border }]}
            onPress={onClose}
          >
            <Text style={[styles.cancelButtonText, { color: theme.foreground }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  contentContainer: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 24,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 24,
  },
  securityNote: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 32,
    fontStyle: 'italic',
  },
  loadingContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
    padding: 16,
    backgroundColor: 'hsl(0, 70%, 95%)',
    borderRadius: 8,
    maxWidth: '100%',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 8,
    marginBottom: 16,
    minWidth: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 8,
    marginBottom: 16,
    minWidth: 250,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 250,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});