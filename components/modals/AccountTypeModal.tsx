
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type AccountType = {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
};

type AccountTypeModalProps = {
  visible: boolean;
  onClose: () => void;
  onSelectType: (accountType: AccountType) => void;
};

const accountTypes: AccountType[] = [
  {
    id: 'depository',
    name: 'Bank Account',
    description: 'Checking, savings, and other bank accounts',
    icon: 'university',
    color: 'hsl(210, 70%, 60%)',
  },
  {
    id: 'credit',
    name: 'Credit Card',
    description: 'Credit cards and lines of credit',
    icon: 'credit-card',
    color: 'hsl(330, 70%, 60%)',
  },
  {
    id: 'investment',
    name: 'Investments',
    description: 'Investment and brokerage accounts',
    icon: 'line-chart',
    color: 'hsl(150, 70%, 60%)',
  },
  {
    id: 'loan',
    name: 'Loan Accounts',
    description: 'Mortgages, student loans, and other loans',
    icon: 'home',
    color: 'hsl(30, 70%, 60%)',
  },
];

export default function AccountTypeModal({ visible, onClose, onSelectType }: AccountTypeModalProps) {
  const { theme } = useTheme();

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
            Select Account Type
          </Text>
          <TouchableOpacity onPress={onClose}>
            <FontAwesome name="times" size={24} color={theme.foreground} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <Text style={[styles.subtitle, { color: theme.secondary }]}>
            Choose the type of account you'd like to connect:
          </Text>

          {accountTypes.map((accountType) => (
            <TouchableOpacity
              key={accountType.id}
              style={[styles.accountTypeCard, { 
                backgroundColor: theme.card, 
                borderColor: theme.border 
              }]}
              onPress={() => onSelectType(accountType)}
            >
              <View style={[styles.iconContainer, { backgroundColor: accountType.color }]}>
                <FontAwesome name={accountType.icon as any} size={24} color="#fff" />
              </View>
              <View style={styles.accountTypeContent}>
                <Text style={[styles.accountTypeName, { color: theme.foreground }]}>
                  {accountType.name}
                </Text>
                <Text style={[styles.accountTypeDescription, { color: theme.secondary }]}>
                  {accountType.description}
                </Text>
              </View>
              <FontAwesome name="chevron-right" size={16} color={theme.secondary} />
            </TouchableOpacity>
          ))}
        </ScrollView>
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
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  accountTypeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  accountTypeContent: {
    flex: 1,
  },
  accountTypeName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountTypeDescription: {
    fontSize: 14,
    lineHeight: 18,
  },
});
