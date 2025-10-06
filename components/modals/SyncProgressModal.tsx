import React from 'react';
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

type SyncProgressModalProps = {
  visible: boolean;
  onClose: () => void;
  progress: number;
  status: string;
  isComplete: boolean;
};

export default function SyncProgressModal({
  visible,
  onClose,
  progress,
  status,
  isComplete,
}: SyncProgressModalProps) {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <View style={styles.modalBody}>
            {!isComplete ? (
              <>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.title, { color: theme.foreground }]}>
                  Syncing Transactions
                </Text>
                <Text style={[styles.status, { color: theme.secondary }]}>
                  {status}
                </Text>
                <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progress}%`, backgroundColor: theme.primary },
                    ]}
                  />
                </View>
                <Text style={[styles.percentage, { color: theme.foreground }]}>
                  {progress}% Complete
                </Text>
              </>
            ) : (
              <>
                <View style={[styles.successIcon, { backgroundColor: theme.primary }]}>
                  <FontAwesome name="check" size={40} color="#fff" />
                </View>
                <Text style={[styles.title, { color: theme.foreground }]}>
                  Sync Complete!
                </Text>
                <Text style={[styles.status, { color: theme.secondary }]}>
                  All transactions have been imported successfully
                </Text>
                <TouchableOpacity
                  style={[styles.closeButton, { backgroundColor: theme.primary }]}
                  onPress={onClose}
                >
                  <Text style={styles.closeButtonText}>Done</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 30,
  },
  modalBody: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 10,
  },
  status: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  progressBar: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentage: {
    fontSize: 16,
    fontWeight: '600',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButton: {
    marginTop: 20,
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
