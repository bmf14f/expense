import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { mockUser, mockCategories, mockBankAccounts } from '@/constants/mockData';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AddCategoryModal from '@/components/modals/AddCategoryModal';
import PlaidLinkModal from '@/components/modals/PlaidLinkModal';
import SyncProgressModal from '@/components/modals/SyncProgressModal';

export default function SettingsPage() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { signOut, user } = useAuth();
  const [monthlyIncome, setMonthlyIncome] = useState(mockUser.monthlyIncome.toString());
  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);
  const [isPlaidLinkModalOpen, setIsPlaidLinkModalOpen] = useState(false);
  const [isSyncProgressModalOpen, setIsSyncProgressModalOpen] = useState(false);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            await signOut();
          }
        }
      ]
    );
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Profile</Text>
        <View style={styles.profileSection}>
          <View style={[styles.profileAvatar, { backgroundColor: theme.primary }]}>
            {mockUser.profileImageUrl ? (
              <Image source={{ uri: mockUser.profileImageUrl }} style={styles.profileImage} />
            ) : (
              <Text style={styles.profileInitials}>
                {getInitials(mockUser.firstName, mockUser.lastName)}
              </Text>
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: theme.foreground }]}>
              {mockUser.firstName} {mockUser.lastName}
            </Text>
            <Text style={[styles.profileEmail, { color: theme.secondary }]}>
              {mockUser.email}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={[styles.signOutButton, { borderColor: theme.border }]} onPress={handleSignOut}>
          <Text style={[styles.signOutText, { color: 'hsl(0, 70%, 50%)' }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Monthly Income</Text>
        <Text style={[styles.description, { color: theme.secondary }]}>
          Set your after-tax monthly income for budget calculations
        </Text>
        <View style={styles.incomeInputContainer}>
          <Text style={[styles.currencySymbol, { color: theme.foreground }]}>$</Text>
          <TextInput
            style={[styles.incomeInput, { borderColor: theme.border, color: theme.foreground }]}
            value={monthlyIncome}
            onChangeText={setMonthlyIncome}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor={theme.secondary}
          />
        </View>
        <TouchableOpacity style={[styles.updateButton, { backgroundColor: theme.primary }]}>
          <Text style={styles.updateButtonText}>Update Income</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Theme</Text>
        <TouchableOpacity
          style={[styles.themeToggle, { borderColor: theme.border }]}
          onPress={toggleTheme}
        >
          <View style={styles.themeToggleLeft}>
            <FontAwesome name={isDark ? 'moon-o' : 'sun-o'} size={20} color={theme.primary} />
            <Text style={[styles.themeToggleText, { color: theme.foreground }]}>
              {isDark ? 'Dark Mode' : 'Light Mode'}
            </Text>
          </View>
          <FontAwesome name="toggle-on" size={28} color={theme.primary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Connected Bank Accounts</Text>
        <Text style={[styles.description, { color: theme.secondary }]}>
          Manage your connected bank accounts and sync transactions
        </Text>
        {mockBankAccounts.map((account) => (
          <View key={account.id} style={[styles.accountCard, { borderColor: theme.border }]}>
            <View style={styles.accountHeader}>
              <View style={styles.accountLeft}>
                <FontAwesome
                  name={account.accountType === 'checking' ? 'bank' : 'credit-card'}
                  size={20}
                  color={theme.primary}
                />
                <View style={styles.accountDetails}>
                  <Text style={[styles.accountName, { color: theme.foreground }]}>
                    {account.accountName}
                  </Text>
                  <Text style={[styles.accountMask, { color: theme.secondary }]}>
                    ••••{account.mask}
                  </Text>
                </View>
              </View>
              <TouchableOpacity>
                <FontAwesome name="times-circle" size={20} color="hsl(0, 70%, 50%)" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.lastSync, { color: theme.secondary }]}>
              Last synced: {account.lastSyncAt.toLocaleString()}
            </Text>
          </View>
        ))}
        <TouchableOpacity 
          style={[styles.addAccountButton, { backgroundColor: theme.primary }]}
          onPress={() => setIsPlaidLinkModalOpen(true)}
        >
          <FontAwesome name="plus" size={16} color="#fff" />
          <Text style={styles.addAccountText}>Connect New Account</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.syncButton, { borderColor: theme.border }]}
          onPress={() => setIsSyncProgressModalOpen(true)}
        >
          <FontAwesome name="refresh" size={16} color={theme.primary} />
          <Text style={[styles.syncButtonText, { color: theme.primary }]}>Sync Transactions</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Expense Categories</Text>
        <Text style={[styles.description, { color: theme.secondary }]}>
          Manage your expense categories
        </Text>
        <View style={styles.categoriesGrid}>
          {mockCategories.map((category) => (
            <View
              key={category.id}
              style={[styles.categoryChip, { borderColor: theme.border, backgroundColor: category.color }]}
            >
              <Text style={styles.categoryChipText}>{category.name}</Text>
              {category.isDefault && (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultBadgeText}>Default</Text>
                </View>
              )}
            </View>
          ))}
        </View>
        <TouchableOpacity 
          style={[styles.addCategoryButton, { borderColor: theme.border }]}
          onPress={() => setIsAddCategoryModalOpen(true)}
        >
          <FontAwesome name="plus" size={16} color={theme.primary} />
          <Text style={[styles.addCategoryText, { color: theme.primary }]}>Add Custom Category</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Notifications</Text>
        <View style={[styles.notificationRow, { borderBottomColor: theme.border }]}>
          <Text style={[styles.notificationLabel, { color: theme.foreground }]}>
            Budget Alerts (80% & 100%)
          </Text>
          <FontAwesome name="toggle-on" size={28} color={theme.primary} />
        </View>
        <View style={styles.notificationRow}>
          <Text style={[styles.notificationLabel, { color: theme.foreground }]}>
            Transaction Sync Notifications
          </Text>
          <FontAwesome name="toggle-off" size={28} color={theme.border} />
        </View>
      </View>

      <AddCategoryModal
        visible={isAddCategoryModalOpen}
        onClose={() => setIsAddCategoryModalOpen(false)}
        onSave={(category) => {
          Alert.alert('Success', 'Category created successfully!');
          setIsAddCategoryModalOpen(false);
        }}
      />

      <PlaidLinkModal
        visible={isPlaidLinkModalOpen}
        onClose={() => setIsPlaidLinkModalOpen(false)}
        onSuccess={() => {
          Alert.alert('Success', 'Bank account connected successfully!');
          setIsPlaidLinkModalOpen(false);
        }}
      />

      <SyncProgressModal
        visible={isSyncProgressModalOpen}
        onClose={() => setIsSyncProgressModalOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
  },
  description: {
    fontSize: 14,
    marginBottom: 15,
    lineHeight: 20,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  profileInitials: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
  },
  signOutButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '600',
  },
  incomeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  incomeInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  updateButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  themeToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  themeToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeToggleText: {
    fontSize: 16,
    fontWeight: '600',
  },
  accountCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountDetails: {
    marginLeft: 12,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountMask: {
    fontSize: 12,
  },
  lastSync: {
    fontSize: 12,
  },
  addAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
  },
  addAccountText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  syncButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 15,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryChipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  defaultBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  defaultBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  addCategoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  addCategoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  notificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  notificationLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
