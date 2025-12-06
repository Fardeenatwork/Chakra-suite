import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { FAB } from "@/components/FAB";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { Transaction, Account, TransactionCategory } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const categoryIcons: Record<TransactionCategory, keyof typeof Feather.glyphMap> = {
  food: "coffee",
  transport: "truck",
  bills: "file-text",
  shopping: "shopping-bag",
  entertainment: "film",
  health: "heart",
  education: "book",
  other: "more-horizontal",
};

const categoryColors: Record<TransactionCategory, string> = {
  food: "#F97316",
  transport: "#3B82F6",
  bills: "#8B5CF6",
  shopping: "#EC4899",
  entertainment: "#EAB308",
  health: "#10B981",
  education: "#06B6D4",
  other: "#64748B",
};

const defaultAccounts: Account[] = [
  { id: "razorpay", platform: "razorpay", balance: 15420.5, name: "Razorpay", lastUpdated: new Date().toISOString() },
  { id: "phonepe", platform: "phonepe", balance: 8750.25, name: "PhonePe", lastUpdated: new Date().toISOString() },
  { id: "paytm", platform: "paytm", balance: 3200.0, name: "Paytm", lastUpdated: new Date().toISOString() },
];

const sampleTransactions: Transaction[] = [
  { id: "t1", amount: 250, type: "expense", category: "food", platform: "phonepe", description: "Lunch at cafe", date: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: "t2", amount: 500, type: "expense", category: "transport", platform: "paytm", description: "Uber ride", date: new Date(Date.now() - 86400000).toISOString(), createdAt: new Date().toISOString() },
  { id: "t3", amount: 1200, type: "expense", category: "bills", platform: "razorpay", description: "Electricity bill", date: new Date(Date.now() - 172800000).toISOString(), createdAt: new Date().toISOString() },
  { id: "t4", amount: 5000, type: "income", category: "other", platform: "razorpay", description: "Freelance payment", date: new Date(Date.now() - 259200000).toISOString(), createdAt: new Date().toISOString() },
];

export default function WalletScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const [loadedAccounts, loadedTransactions] = await Promise.all([
      storage.accounts.getAll(),
      storage.transactions.getAll(),
    ]);
    setAccounts(loadedAccounts.length > 0 ? loadedAccounts : defaultAccounts);
    setTransactions(loadedTransactions.length > 0 ? loadedTransactions : sampleTransactions);
    if (loadedAccounts.length === 0) {
      await storage.accounts.save(defaultAccounts);
    }
    if (loadedTransactions.length === 0) {
      await storage.transactions.save(sampleTransactions);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const thisMonthExpenses = transactions
    .filter((t) => {
      const d = new Date(t.date);
      const now = new Date();
      return t.type === "expense" && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, t) => sum + t.amount, 0);

  const categorySpending = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<TransactionCategory, number>);

  const topCategories = Object.entries(categorySpending)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl + 80,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <LinearGradient
          colors={[ChakraColors.primary, ChakraColors.primaryDark]}
          style={styles.balanceCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <ThemedText type="body" style={styles.balanceLabel}>
            Total Balance
          </ThemedText>
          <ThemedText style={styles.balanceAmount}>
            ${totalBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </ThemedText>
          <View style={styles.balanceFooter}>
            <View style={styles.balanceMetric}>
              <Feather name="trending-down" size={16} color="#FCA5A5" />
              <ThemedText type="small" style={styles.balanceMetricText}>
                ${thisMonthExpenses.toFixed(0)} spent this month
              </ThemedText>
            </View>
          </View>
        </LinearGradient>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.accountsContainer}
        >
          {accounts.map((account) => (
            <View
              key={account.id}
              style={[styles.accountCard, { backgroundColor: theme.backgroundDefault }]}
            >
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {account.name}
              </ThemedText>
              <ThemedText type="h4" style={{ marginTop: Spacing.xs }}>
                ${account.balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </ThemedText>
            </View>
          ))}
        </ScrollView>

        <ThemedText type="h3" style={styles.sectionTitle}>
          Spending by Category
        </ThemedText>
        <View style={styles.categoriesGrid}>
          {topCategories.map(([category, amount]) => (
            <View
              key={category}
              style={[styles.categoryCard, { backgroundColor: theme.backgroundDefault }]}
            >
              <View
                style={[
                  styles.categoryIcon,
                  { backgroundColor: categoryColors[category as TransactionCategory] + "20" },
                ]}
              >
                <Feather
                  name={categoryIcons[category as TransactionCategory]}
                  size={20}
                  color={categoryColors[category as TransactionCategory]}
                />
              </View>
              <ThemedText type="small" style={{ marginTop: Spacing.sm, textTransform: "capitalize" }}>
                {category}
              </ThemedText>
              <ThemedText type="h4" style={{ color: categoryColors[category as TransactionCategory] }}>
                ${amount.toFixed(0)}
              </ThemedText>
            </View>
          ))}
        </View>

        <ThemedText type="h3" style={styles.sectionTitle}>
          Recent Transactions
        </ThemedText>
        {transactions.slice(0, 10).map((t) => (
          <Pressable
            key={t.id}
            style={({ pressed }) => [
              styles.transactionItem,
              { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={() => navigation.navigate("TransactionModal", { transactionId: t.id })}
          >
            <View
              style={[
                styles.transactionIcon,
                { backgroundColor: categoryColors[t.category] + "20" },
              ]}
            >
              <Feather
                name={categoryIcons[t.category]}
                size={20}
                color={categoryColors[t.category]}
              />
            </View>
            <View style={styles.transactionContent}>
              <ThemedText type="body" numberOfLines={1}>
                {t.description || t.category}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {formatDate(t.date)} • {t.platform}
              </ThemedText>
            </View>
            <ThemedText
              type="h4"
              style={{ color: t.type === "expense" ? ChakraColors.error : ChakraColors.success }}
            >
              {t.type === "expense" ? "-" : "+"}${t.amount.toFixed(2)}
            </ThemedText>
          </Pressable>
        ))}
      </ScrollView>

      <FAB icon="plus" onPress={() => navigation.navigate("TransactionModal", {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  balanceCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  balanceLabel: {
    color: "rgba(255,255,255,0.8)",
    marginBottom: Spacing.xs,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  balanceFooter: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
  },
  balanceMetric: {
    flexDirection: "row",
    alignItems: "center",
  },
  balanceMetricText: {
    color: "rgba(255,255,255,0.9)",
    marginLeft: Spacing.xs,
  },
  accountsContainer: {
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  accountCard: {
    width: 140,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginRight: Spacing.md,
  },
  sectionTitle: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  categoryCard: {
    width: "47%",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  transactionContent: {
    flex: 1,
  },
});
