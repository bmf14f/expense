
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
  Linking,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';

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

  const serverUrl = process.env.EXPO_PUBLIC_SERVER_URL || 
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000');

  useEffect(() => {
    if (visible && Platform.OS === 'web') {
      // Listen for messages from popup window
      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== serverUrl) return;
        
        try {
          const data = event.data;
          
          if (data.type === 'SUCCESS') {
            onSuccess(data.publicToken, data.metadata);
            onClose();
          } else if (data.type === 'ERROR') {
            setError(data.error);
            Alert.alert('Connection Error', data.error);
          } else if (data.type === 'EXIT') {
            onClose();
          }
        } catch (e) {
          console.error('Error parsing popup message:', e);
        }
      };

      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }
  }, [visible, onSuccess, onClose, serverUrl]);

  // Check for return from mobile Plaid navigation
  useEffect(() => {
    if (visible && Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
      try {
        const plaidResult = sessionStorage.getItem('plaidSuccess');
        if (plaidResult) {
          try {
            const result = JSON.parse(plaidResult);
            sessionStorage.removeItem('plaidSuccess');
            sessionStorage.removeItem('plaidReturnData');
            
            if (result.success) {
              // Simulate the success callback with the account data
              onSuccess('mobile_success', result.accounts);
              onClose();
            } else {
              setError(result.error);
              Alert.alert('Connection Error', result.error);
            }
          } catch (e) {
            console.error('Error parsing Plaid result:', e);
          }
        }
      } catch (e) {
        console.error('SessionStorage not available:', e);
      }
    }
  }, [visible, onSuccess, onClose]);

  const handleConnectAccount = async () => {
    if (Platform.OS === 'web') {
      setLoading(true);
      setError(null);

      // For Safari iOS and other mobile browsers, navigate directly instead of popup
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const plaidLinkUrl = `${serverUrl}/api/plaid/link?userId=${userId}${accountType ? `&accountType=${accountType}` : ''}`;
      
      if (isMobile) {
        // Store current page info for return navigation
        try {
          if (window.sessionStorage) {
            sessionStorage.setItem('plaidReturnData', JSON.stringify({
              returnUrl: window.location.href,
              userId,
              accountType
            }));
          }
        } catch (e) {
          console.warn('SessionStorage not available, proceeding without state storage');
        }
        
        // Navigate directly to Plaid page
        window.location.href = plaidLinkUrl;
      } else {
        // Desktop browsers can still use popup
        const popup = window.open(
          plaidLinkUrl,
          'plaid-link',
          'width=600,height=700,scrollbars=yes,resizable=yes,status=yes,location=yes,menubar=no,toolbar=no'
        );

        if (!popup) {
          setError('Popup was blocked. Please allow popups for this site and try again.');
          setLoading(false);
          return;
        }

        // Check if popup is closed
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            setLoading(false);
          }
        }, 1000);
      }
    } else {
      // For React Native (iPhone/Android), open Safari with Plaid link
      setLoading(true);
      setError(null);

      const plaidLinkUrl = `${serverUrl}/api/plaid/link?userId=${userId}${accountType ? `&accountType=${accountType}` : ''}&mobile=true`;
      
      try {
        const supported = await Linking.canOpenURL(plaidLinkUrl);
        if (supported) {
          await Linking.openURL(plaidLinkUrl);
          
          // Show instructions to user
          Alert.alert(
            'Opening Safari', 
            'You will now be taken to Safari to securely connect your bank account. After completing the connection, return to this app.',
            [
              { 
                text: 'OK',
                onPress: () => {
                  setLoading(false);
                  onClose(); // Close the modal since they're going to Safari
                }
              }
            ]
          );
        } else {
          setError('Cannot open browser. Please try again.');
          setLoading(false);
        }
      } catch (error) {
        console.error('Error opening Plaid link:', error);
        setError('Failed to open browser. Please try again.');
        setLoading(false);
      }
    }
  };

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

          {Platform.OS !== 'web' && (
            <Text style={[styles.mobileInfoText, { color: theme.secondary }]}>
              You'll be taken to Safari to securely connect your account, then return to this app.
            </Text>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <FontAwesome name="exclamation-triangle" size={24} color="hsl(0, 70%, 50%)" />
              <Text style={[styles.errorText, { color: theme.foreground }]}>
                {error}
              </Text>
            </View>
          )}

          <TouchableOpacity 
            style={[
              styles.connectButton, 
              { 
                backgroundColor: loading ? theme.border : theme.primary,
                opacity: loading ? 0.7 : 1 
              }
            ]}
            onPress={handleConnectAccount}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <FontAwesome name="bank" size={16} color="#fff" />
                <Text style={styles.connectButtonText}>
                  {Platform.OS === 'web' ? 'Open Plaid Connection' : 'Open in Safari'}
                </Text>
              </>
            )}
          </TouchableOpacity>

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
    marginBottom: 16,
    lineHeight: 24,
  },
  mobileInfoText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    fontStyle: 'italic',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
    padding: 16,
    backgroundColor: 'hsl(0, 70%, 95%)',
    borderRadius: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: 'hsl(0, 70%, 50%)',
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 16,
    minWidth: 200,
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
    minWidth: 200,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
