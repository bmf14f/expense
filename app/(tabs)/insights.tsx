import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import {
  mockExpenses,
  mockUser,
  mockBankAccounts,
  generateMonthlyData,
  calculateCategoryBreakdown,
} from '@/constants/mockData';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { chartColors } from '@/constants/Theme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { generateSpendingInsights } from '@/utils/aiInsights';

export default function InsightsPage() {
  const { theme } = useTheme();
  const [dateRange, setDateRange] = useState('This Month');
  const [aiInsights, setAiInsights] = useState<Array<{id: string; text: string; icon: string; color: string}>>([]);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);

  const totalSpent = mockExpenses.reduce((sum, expense) => 
    !expense.excludeFromBudget ? sum + expense.amount : sum, 0
  );
  const remaining = mockUser.monthlyIncome - totalSpent;
  const spendingRate = totalSpent / 30;

  const monthlyData = generateMonthlyData();
  const categoryBreakdown = calculateCategoryBreakdown(mockExpenses);

  const barChartData = {
    labels: monthlyData.map((d) => d.month),
    datasets: [{
      data: monthlyData.map((d) => d.spending),
    }],
  };

  const pieChartData = Object.entries(categoryBreakdown).map(([name, amount], index) => ({
    name,
    amount,
    color: chartColors[index % chartColors.length],
    legendFontColor: theme.foreground,
    legendFontSize: 12,
  }));

  useEffect(() => {
    const loadInsights = async () => {
      setIsLoadingInsights(true);
      try {
        const insights = await generateSpendingInsights(mockExpenses, mockUser.monthlyIncome);
        const formattedInsights = (insights as any).map((insight: any, index: number) => ({
          ...insight,
          icon: index === 0 ? 'lightbulb-o' : index === 1 ? 'line-chart' : index === 2 ? 'exclamation-triangle' : 'info-circle',
        }));
        setAiInsights(formattedInsights);
      } catch (error) {
        setAiInsights([{
          id: '1',
          text: 'Unable to generate AI insights. Please check your XAI_API_KEY.',
          icon: 'exclamation-circle',
          color: chartColors[0],
        }]);
      } finally {
        setIsLoadingInsights(false);
      }
    };
    
    loadInsights();
  }, []);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.dateRangeSelector}>
        <TouchableOpacity
          style={[styles.dateButton, { borderColor: theme.border, backgroundColor: dateRange === 'This Month' ? theme.primary : theme.card }]}
          onPress={() => setDateRange('This Month')}
        >
          <Text style={[styles.dateButtonText, { color: dateRange === 'This Month' ? '#fff' : theme.foreground }]}>
            This Month
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dateButton, { borderColor: theme.border, backgroundColor: dateRange === 'This Year' ? theme.primary : theme.card }]}
          onPress={() => setDateRange('This Year')}
        >
          <Text style={[styles.dateButtonText, { color: dateRange === 'This Year' ? '#fff' : theme.foreground }]}>
            This Year
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.metricLabel, { color: theme.secondary }]}>Total Spending</Text>
          <Text style={[styles.metricValue, { color: theme.foreground }]}>
            ${totalSpent.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.metricLabel, { color: theme.secondary }]}>Monthly Income</Text>
          <Text style={[styles.metricValue, { color: theme.foreground }]}>
            ${mockUser.monthlyIncome.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.metricLabel, { color: theme.secondary }]}>Remaining</Text>
          <Text style={[styles.metricValue, { color: remaining >= 0 ? theme.primary : 'hsl(0, 70%, 50%)' }]}>
            ${remaining.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.metricLabel, { color: theme.secondary }]}>Daily Average</Text>
          <Text style={[styles.metricValue, { color: theme.foreground }]}>
            ${spendingRate.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Account Balances</Text>
        {mockBankAccounts.map((account) => (
          <View key={account.id} style={styles.accountRow}>
            <View style={styles.accountLeft}>
              <FontAwesome 
                name={account.accountType === 'checking' ? 'bank' : 'credit-card'} 
                size={20} 
                color={theme.primary} 
              />
              <View style={styles.accountInfo}>
                <Text style={[styles.accountName, { color: theme.foreground }]}>
                  {account.accountName}
                </Text>
                <Text style={[styles.accountMask, { color: theme.secondary }]}>
                  ••••{account.mask} • Synced {account.lastSyncAt.toLocaleDateString()}
                </Text>
              </View>
            </View>
            <Text style={[styles.accountBalance, { color: account.currentBalance >= 0 ? theme.primary : 'hsl(0, 70%, 50%)' }]}>
              ${Math.abs(account.currentBalance).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Monthly Spending Trend</Text>
        <BarChart
          data={barChartData}
          width={Dimensions.get('window').width - 60}
          height={220}
          yAxisLabel="$"
          chartConfig={{
            backgroundColor: theme.card,
            backgroundGradientFrom: theme.card,
            backgroundGradientTo: theme.card,
            decimalPlaces: 0,
            color: (opacity = 1) => theme.primary,
            labelColor: (opacity = 1) => theme.foreground,
            style: {
              borderRadius: 16,
            },
          }}
          style={{
            marginVertical: 8,
            borderRadius: 16,
          }}
        />
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>Category Breakdown</Text>
        {pieChartData.length > 0 && (
          <PieChart
            data={pieChartData}
            width={Dimensions.get('window').width - 60}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(26, 255, 146, ${opacity})`,
            }}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        )}
        <View style={styles.categoryList}>
          {Object.entries(categoryBreakdown).map(([name, amount], index) => {
            const percentage = (amount / totalSpent) * 100;
            return (
              <View key={name} style={styles.categoryItem}>
                <View style={styles.categoryItemLeft}>
                  <View style={[styles.colorIndicator, { backgroundColor: chartColors[index % chartColors.length] }]} />
                  <Text style={[styles.categoryName, { color: theme.foreground }]}>{name}</Text>
                </View>
                <View style={styles.categoryItemRight}>
                  <Text style={[styles.categoryAmount, { color: theme.foreground }]}>
                    ${amount.toFixed(2)}
                  </Text>
                  <Text style={[styles.categoryPercentage, { color: theme.secondary }]}>
                    {percentage.toFixed(1)}%
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.foreground }]}>AI-Generated Insights</Text>
        <Text style={[styles.subtitle, { color: theme.secondary }]}>
          Powered by XAI (Grok)
        </Text>
        {isLoadingInsights ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.secondary }]}>
              Generating insights...
            </Text>
          </View>
        ) : (
          aiInsights.map((insight) => (
            <View key={insight.id} style={[styles.insightRow, { borderColor: theme.border }]}>
              <FontAwesome name={insight.icon} size={20} color={insight.color} />
              <Text style={[styles.insightText, { color: theme.foreground }]}>
                {insight.text}
              </Text>
            </View>
          ))
        )}
      </View>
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
  dateRangeSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  dateButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  dateButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  metricCard: {
    width: '48%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
  },
  metricLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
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
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 12,
    marginBottom: 15,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  accountInfo: {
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
  accountBalance: {
    fontSize: 16,
    fontWeight: '700',
  },
  categoryList: {
    marginTop: 20,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  categoryItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryItemRight: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryPercentage: {
    fontSize: 12,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  insightText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  loadingContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
  },
});
