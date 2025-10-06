import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { PieChart } from "react-native-chart-kit";
import AddExpenseModal from "@/components/modals/AddExpenseModal";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  calculateCategoryBreakdown,
  Profile,
  Category,
  Expense,
} from "@/lib/database";

export default function Dashboard() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { profile, categories, expenses, loading, addExpense } = useData();

  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.background,
            justifyContent: "center",
            alignItems: "center",
          },
        ]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.foreground }]}>
          Loading...
        </Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.background,
            justifyContent: "center",
            alignItems: "center",
          },
        ]}
      >
        <Text style={[styles.errorText, { color: theme.foreground }]}>
          Failed to load profile data
        </Text>
      </View>
    );
  }

  const totalSpent = expenses.reduce(
    (sum, expense) =>
      !expense.exclude_from_budget ? sum + expense.amount : sum,
    0,
  );
  const remaining = profile.monthly_income - totalSpent;
  const budgetUsed = (totalSpent / profile.monthly_income) * 100;

  const categoryBreakdown = calculateCategoryBreakdown(expenses, categories);
  const chartData = Object.entries(categoryBreakdown).map(
    ([name, amount], index) => ({
      name,
      amount,
      color: `hsl(${index * 60}, 70%, 60%)`,
      legendFontColor: theme.foreground,
      legendFontSize: 12,
    }),
  );

  const getBudgetColor = () => {
    if (budgetUsed >= 100) return "hsl(0, 70%, 50%)";
    if (budgetUsed >= 80) return "hsl(42, 92%, 56%)";
    return theme.primary;
  };

  const firstName = profile.full_name?.split(" ")[0] || "User";

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.welcomeText, { color: theme.foreground }]}>
          Welcome back, {firstName}!
        </Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={() => setIsAddExpenseModalOpen(true)}
        >
          <Text style={styles.addButtonText}>+ Add Expense</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.overviewGrid}>
        <View
          style={[
            styles.overviewCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>
            Monthly Income
          </Text>
          <Text style={[styles.overviewValue, { color: theme.primary }]}>
            ${profile.monthly_income.toFixed(2)}
          </Text>
        </View>
        <View
          style={[
            styles.overviewCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>
            Spent This Month
          </Text>
          <Text style={[styles.overviewValue, { color: "hsl(0, 70%, 50%)" }]}>
            ${totalSpent.toFixed(2)}
          </Text>
        </View>
        <View
          style={[
            styles.overviewCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>
            Remaining
          </Text>
          <Text
            style={[
              styles.overviewValue,
              { color: remaining >= 0 ? theme.primary : "hsl(0, 70%, 50%)" },
            ]}
          >
            ${remaining.toFixed(2)}
          </Text>
        </View>
        <View
          style={[
            styles.overviewCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.overviewLabel, { color: theme.secondary }]}>
            Budget Used
          </Text>
          <Text style={[styles.overviewValue, { color: getBudgetColor() }]}>
            {budgetUsed.toFixed(1)}%
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>
          Budget Progress
        </Text>
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(budgetUsed, 100)}%`,
                  backgroundColor: getBudgetColor(),
                },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: theme.foreground }]}>
            ${totalSpent.toFixed(2)} of ${profile.monthly_income.toFixed(2)}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>
          Recent Transactions
        </Text>
        {expenses.slice(0, 5).map((expense) => {
          const category = categories.find(
            (cat) => cat.id === expense.category_id,
          );
          return (
            <View key={expense.id} style={styles.transactionRow}>
              <View style={styles.transactionLeft}>
                <Text
                  style={[
                    styles.transactionDescription,
                    { color: theme.foreground },
                  ]}
                >
                  {expense.description}
                </Text>
                <Text
                  style={[styles.transactionDate, { color: theme.secondary }]}
                >
                  {category?.name || "Other"} •{" "}
                  {new Date(expense.date).toLocaleDateString()}
                </Text>
              </View>
              <Text
                style={[styles.transactionAmount, { color: theme.foreground }]}
              >
                ${expense.amount.toFixed(2)}
              </Text>
            </View>
          );
        })}
        <TouchableOpacity style={styles.viewAllButton}>
          <Text style={[styles.viewAllText, { color: theme.primary }]}>
            View all →
          </Text>
        </TouchableOpacity>
      </View>

      {chartData.length > 0 && (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.foreground }]}>
            Spending by Category
          </Text>
          <PieChart
            data={chartData}
            width={Dimensions.get("window").width - 60}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(26, 255, 146, ${opacity})`,
            }}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        </View>
      )}

      <AddExpenseModal
        visible={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        onSave={async (expenseData) => {
          if (!user) return;

          try {
            const categoryId = categories.find(
              (cat) => cat.name === expenseData.category,
            )?.id;
            await addExpense({
              user_id: user.id,
              category_id: categoryId || null,
              amount: expenseData.amount,
              description: expenseData.description,
              date: expenseData.date.toISOString(),
              exclude_from_budget: expenseData.excludeFromBudget || false,
            });

            Alert.alert("Success", "Expense added successfully!");
            setIsAddExpenseModalOpen(false);
          } catch (error) {
            console.error("Error adding expense:", error);
            Alert.alert("Error", "Failed to add expense. Please try again.");
          }
        }}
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "700",
  },
  addButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 15,
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  overviewCard: {
    width: "48%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
  },
  overviewLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  overviewValue: {
    fontSize: 24,
    fontWeight: "700",
  },
  progressContainer: {
    gap: 10,
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    textAlign: "center",
  },
  transactionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  transactionLeft: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "700",
  },
  viewAllButton: {
    marginTop: 10,
    alignItems: "center",
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "600",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
});
