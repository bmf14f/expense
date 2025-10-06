import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AddCategoryModal from '@/components/modals/AddCategoryModal';
import PlaidLinkModal from '@/components/modals/PlaidLinkModal';
import AccountTypeModal from '@/components/modals/AccountTypeModal';

// Assuming serverUrl is defined elsewhere or imported, e.g.:
// import { serverUrl } from '@/config/api'; 
// For the sake of this example, let's define a placeholder
const serverUrl = 'http://localhost:3000'; // Replace with your actual server URL

export default function SettingsPage() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { signOut, user } = useAuth();
  const { 
    profile, 
    categories, 
    loading, 
    updateUserProfile, 
    addCategory
  } = useData();

  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);
  const [isAccountTypeModalOpen, setIsAccountTypeModalOpen] = useState(false);
  const [isPlaidLinkModalOpen, setIsPlaidLinkModalOpen] = useState(false);
  const [selectedAccountType, setSelectedAccountType] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setMonthlyIncome(profile.monthly_income.toString());
    }
  }, [profile]);

  const handleUpdateIncome = async () => {
    if (!user || !profile) return;

    const income = parseFloat(monthlyIncome);
    if (isNaN(income) || income < 0) {
      Alert.alert('Error', 'Please enter a valid income amount.');
      return;
    }

    try {
      await updateUserProfile({ monthly_income: income });
      Alert.alert('Success', 'Monthly income updated successfully!');
    } catch (error) {
      console.error('Error updating income:', error);
      Alert.alert('Error', 'Failed to update income. Please try again.');
    }
  };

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

  const handlePlaidSuccess = async (publicToken: string, metadata: any) => {
    if (!user) return;

    try {
      console.log('Handling Plaid success:', { publicToken: publicToken ? '[SET]' : '[MISSING]', metadata });

      const response = await fetch(`${serverUrl}/api/plaid/exchange_public_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          publicToken: publicToken,
          userId: user?.id
        })
      });

      const data = await response.json();

      if (response.ok) {        
        Alert.alert(
          'Success', 
          `Successfully connected ${data.accounts?.length || 0} account(s)!`,
          [{ text: 'OK', onPress: () => {
            // Close modals and reset state
            setIsPlaidLinkModalOpen(false);
            setSelectedAccountType(null);
            // Optionally refresh data here if you have bank accounts in your data context
          }}]
        );
      } else {
        Alert.alert('Error', data.error || 'Failed to connect account');
      }
    } catch (error) {
      console.error('Error connecting account:', error);
      Alert.alert('Error', 'Failed to connect account. Please try again.');
    }
  };

  const getInitials = (fullName: string) => {
    if (!fullName) return 'U';
    const names = fullName.split(' ');
    if (names.length === 1) return names[0][0].toUpperCase();
    return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.foreground }]}>Loading...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[styles.errorText, { color: theme.foreground }]}>Failed to load profile data</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Profile</Text>
        <View style={styles.profileSection}>
          <View style={[styles.profileAvatar, { backgroundColor: theme.primary }]}>
            <Text style={styles.profileInitials}>
              {getInitials(profile.full_name || '')}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: theme.foreground }]}>
              {profile.full_name || 'User'}
            </Text>
            <Text style={[styles.profileEmail, { color: theme.secondary }]}>
              {profile.email}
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
        <TouchableOpacity 
          style={[styles.updateButton, { backgroundColor: theme.primary }]}
          onPress={handleUpdateIncome}
        >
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
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Expense Categories</Text>
        <Text style={[styles.description, { color: theme.secondary }]}>
          Manage your expense categories
        </Text>
        {categories.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.secondary }]}>
            No categories found
          </Text>
        ) : (
          <View style={styles.categoriesGrid}>
            {categories.map((category) => (
              <View
                key={category.id}
                style={[styles.categoryChip, { borderColor: theme.border, backgroundColor: category.color }]}
              >
                <Text style={styles.categoryChipText}>{category.name}</Text>
                {category.is_default && (
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultBadgeText}>Default</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
        <TouchableOpacity 
          style={[styles.addCategoryButton, { borderColor: theme.border }]}
          onPress={() => setIsAddCategoryModalOpen(true)}
        >
          <FontAwesome name="plus" size={16} color={theme.primary} />
          <Text style={[styles.addCategoryText, { color: theme.primary }]}>Add Custom Category</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Connected Accounts</Text>
        <Text style={[styles.description, { color: theme.secondary }]}>
          Connect your bank accounts to automatically sync transactions
        </Text>

        <TouchableOpacity 
          style={[styles.connectAccountButton, { backgroundColor: theme.primary }]}
          onPress={() => setIsAccountTypeModalOpen(true)}
        >
          <FontAwesome name="bank" size={16} color="#fff" />
          <Text style={styles.connectAccountText}>Connect Account</Text>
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
            Expense Notifications
          </Text>
          <FontAwesome name="toggle-off" size={28} color={theme.border} />
        </View>
      </View>

      <AddCategoryModal
        visible={isAddCategoryModalOpen}
        onClose={() => setIsAddCategoryModalOpen(false)}
        onSave={async (categoryData) => {
          if (!user) return;

          try {
            await addCategory({
              user_id: user.id,
              name: categoryData.name,
              color: categoryData.color,
              is_default: false,
            });
            Alert.alert('Success', 'Category created successfully!');
            setIsAddCategoryModalOpen(false);
          } catch (error) {
            console.error('Error creating category:', error);
            Alert.alert('Error', 'Failed to create category. Please try again.');
          }
        }}
      />

      <AccountTypeModal
        visible={isAccountTypeModalOpen}
        onClose={() => setIsAccountTypeModalOpen(false)}
        onSelectType={(accountType) => {
          setSelectedAccountType(accountType.id);
          setIsAccountTypeModalOpen(false);
          setIsPlaidLinkModalOpen(true);
        }}
      />

      <PlaidLinkModal
        visible={isPlaidLinkModalOpen}
        onClose={() => {
          setIsPlaidLinkModalOpen(false);
          setSelectedAccountType(null);
        }}
        onSuccess={handlePlaidSuccess}
        userId={user?.id || ''}
        accountType={selectedAccountType || undefined}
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
  connectAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  connectAccountText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
});