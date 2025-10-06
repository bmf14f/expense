
import React, { useState, useEffect, useRef } from 'react';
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
import { WebView } from 'react-native-webview';

// Import Plaid SDK - it should work on iOS
let PlaidLink: any;
let LinkSuccess: any;
let LinkExit: any;
let LinkLogLevel: any;
let isPlaidAvailable = false;

try {
  const PlaidSDK = require('react-native-plaid-link-sdk');
  PlaidLink = PlaidSDK.PlaidLink;
  LinkSuccess = PlaidSDK.LinkSuccess;
  LinkExit = PlaidSDK.LinkExit;
  LinkLogLevel = PlaidSDK.LinkLogLevel;
  isPlaidAvailable = true;
  console.log('Plaid SDK loaded successfully');
} catch (e) {
  console.log('Plaid SDK not available:', e.message);
  isPlaidAvailable = false;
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
  const [showWebView, setShowWebView] = useState(false);
  const webViewRef = useRef<any>(null);

  const serverUrl = 'https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev';

  // Get link token when modal opens
  useEffect(() => {
    if (visible && !linkToken) {
      console.log('Modal opened, fetching link token for platform:', Platform.OS);
      fetchLinkToken();
    }
  }, [visible, userId, accountType]);

  const fetchLinkToken = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${serverUrl}/api/plaid/link_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          userId,
          accountType: accountType || null
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setLinkToken(data.link_token);
      } else {
        setError(data.error || 'Failed to create link token');
      }
    } catch (err) {
      console.error('Error fetching link token:', err);
      setError('Failed to initialize Plaid connection');
    } finally {
      setLoading(false);
    }
  };

  const handleLinkSuccess = (success: any) => {
    console.log('Plaid Link Success:', success);
    onSuccess(success.publicToken, success.metadata);
    setShowWebView(false);
  };

  const handleLinkExit = (exit: any) => {
    console.log('Plaid Link Exit:', exit);
    if (exit.error) {
      setError(exit.error.errorMessage || 'Connection failed');
      Alert.alert('Connection Error', exit.error.errorMessage || 'Connection failed');
    }
    setShowWebView(false);
  };

  const handleConnectAccount = () => {
    if (!linkToken) {
      setError('Link token not available. Please try again.');
      return;
    }

    setError(null);
    console.log('handleConnectAccount called for platform:', Platform.OS);
    
    if (Platform.OS === 'web') {
      setShowWebView(true);
    } else {
      // For native platforms, try to open WebView if Plaid SDK is not available
      setShowWebView(true);
    }
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      console.log('WebView message:', message);

      if (message.type === 'success') {
        handleLinkSuccess({
          publicToken: message.publicToken,
          metadata: message.metadata,
        });
      } else if (message.type === 'exit') {
        if (message.error) {
          handleLinkExit({ error: message.error });
        } else {
          setShowWebView(false);
        }
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  const getPlaidLinkHTML = () => {
    if (!linkToken) {
      return `
        <!DOCTYPE html>
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body>
            <div style="text-align: center; padding: 20px;">
              <p>Error: No link token available</p>
            </div>
          </body>
        </html>
      `;
    }

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"></script>
          <style>
            body {
              margin: 0;
              padding: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              background-color: #f5f5f5;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            #loading {
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div id="loading">
            <p>Loading Plaid Link...</p>
          </div>
          <script>
            (function() {
              const linkToken = "${linkToken}";
              
              if (!linkToken || linkToken === "null" || linkToken === "undefined") {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'exit',
                  error: { error_message: 'Invalid link token' }
                }));
                return;
              }

              const handler = Plaid.create({
                token: linkToken,
                onSuccess: function(public_token, metadata) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'success',
                    publicToken: public_token,
                    metadata: metadata
                  }));
                },
                onExit: function(err, metadata) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'exit',
                    error: err,
                    metadata: metadata
                  }));
                }
              });

              handler.open();
              document.getElementById('loading').style.display = 'none';
            })();
          </script>
        </body>
      </html>
    `;
  };

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setLinkToken(null);
      setError(null);
      setLoading(false);
    }
  }, [visible]);

  if (showWebView && linkToken) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => {
          setShowWebView(false);
          onClose();
        }}
      >
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.foreground }]}>
              Connect Your Bank Account
            </Text>
            <TouchableOpacity onPress={() => {
              setShowWebView(false);
              onClose();
            }}>
              <FontAwesome name="times" size={24} color={theme.foreground} />
            </TouchableOpacity>
          </View>
          <WebView
            ref={webViewRef}
            source={{ html: getPlaidLinkHTML() }}
            onMessage={handleWebViewMessage}
            style={{ flex: 1 }}
            javaScriptEnabled
            domStorageEnabled
          />
        </View>
      </Modal>
    );
  }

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
              <Text style={[styles.errorText, { color: "hsl(0, 70%, 50%)" }]}>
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
              <TouchableOpacity 
                style={[styles.connectButton, { backgroundColor: theme.primary }]}
                onPress={handleConnectAccount}
              >
                <FontAwesome name="bank" size={16} color="#fff" />
                <Text style={styles.connectButtonText}>
                  Connect Bank Account
                </Text>
              </TouchableOpacity>
            ) : isPlaidAvailable ? (
              <PlaidLink
                tokenConfig={{
                  token: linkToken,
                  logLevel: LinkLogLevel?.ERROR || 'ERROR',
                }}
                onSuccess={handleLinkSuccess}
                onExit={handleLinkExit}
              >
                <TouchableOpacity 
                  style={[styles.connectButton, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    console.log('PlaidLink button pressed');
                    // The PlaidLink component should handle this automatically
                  }}
                >
                  <FontAwesome name="bank" size={16} color="#fff" />
                  <Text style={styles.connectButtonText}>
                    Connect Bank Account
                  </Text>
                </TouchableOpacity>
              </PlaidLink>
            ) : (
              <TouchableOpacity 
                style={[styles.connectButton, { backgroundColor: theme.primary }]}
                onPress={handleConnectAccount}
              >
                <FontAwesome name="bank" size={16} color="#fff" />
                <Text style={styles.connectButtonText}>
                  Connect Bank Account (WebView)
                </Text>
              </TouchableOpacity>
            )
          ) : (
            <TouchableOpacity 
              style={[styles.retryButton, { backgroundColor: theme.secondary }]}
              onPress={fetchLinkToken}
            >
              <FontAwesome name="refresh" size={16} color="#fff" />
              <Text style={styles.connectButtonText}>
                Retry Connection
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            style={[styles.cancelButton, { borderColor: theme.border }]}
            onPress={onClose}
          >
            <Text style={[styles.cancelButtonText, { color: theme.foreground }]}>
              Cancel
            </Text>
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
    ...Platform.select({
      web: {
        boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      },
    }),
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
