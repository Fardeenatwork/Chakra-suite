import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { Transaction, TransactionCategory, PaymentPlatform } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type TransactionModalRouteProp = RouteProp<RootStackParamList, "TransactionModal">;

const categories: { value: TransactionCategory; label: string; icon: keyof typeof Feather.glyphMap; color: string }[] = [
  { value: "food", label: "Food", icon: "coffee", color: "#F97316" },
  { value: "transport", label: "Transport", icon: "truck", color: "#3B82F6" },
  { value: "bills", label: "Bills", icon: "file-text", color: "#8B5CF6" },
  { value: "shopping", label: "Shopping", icon: "shopping-bag", color: "#EC4899" },
  { value: "entertainment", label: "Entertainment", icon: "film", color: "#EAB308" },
  { value: "health", label: "Health", icon: "heart", color: "#10B981" },
  { value: "education", label: "Education", icon: "book", color: "#06B6D4" },
  { value: "other", label: "Other", icon: "more-horizontal", color: "#64748B" },
];

const platforms: { value: PaymentPlatform; label: string }[] = [
  { value: "razorpay", label: "Razorpay" },
  { value: "phonepe", label: "PhonePe" },
  { value: "paytm", label: "Paytm" },
];

export default function TransactionModal() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<TransactionModalRouteProp>();
  const transactionId = route.params?.transactionId;

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState<TransactionCategory>("food");
  const [platform, setPlatform] = useState<PaymentPlatform>("phonepe");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (transactionId) {
        const transactions = await storage.transactions.getAll();
        const transaction = transactions.find((t) => t.id === transactionId);
        if (transaction) {
          setAmount(transaction.amount.toString());
          setType(transaction.type);
          setCategory(transaction.category);
          setPlatform(transaction.platform);
          setDescription(transaction.description || "");
        }
      }
    };
    loadData();
  }, [transactionId]);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: transactionId ? "Transaction Details" : "Add Transaction",
      headerRight: () =>
        transactionId ? (
          <Pressable onPress={handleDelete} style={{ padding: Spacing.sm }}>
            <Feather name="trash-2" size={20} color={ChakraColors.error} />
          </Pressable>
        ) : null,
    });
  }, [navigation, transactionId]);

  const handleSave = async () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    setIsLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const newTransaction: Transaction = {
        id: transactionId || generateId(),
        amount: amountNum,
        type,
        category,
        platform,
        description: description.trim() || undefined,
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      if (transactionId) {
        const transactions = await storage.transactions.getAll();
        const updated = transactions.map((t) =>
          t.id === transactionId ? { ...t, ...newTransaction } : t
        );
        await storage.transactions.save(updated);
      } else {
        await storage.transactions.add(newTransaction);
      }

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "Failed to save transaction");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Transaction", "Are you sure you want to delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (transactionId) {
            await storage.transactions.delete(transactionId);
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            navigation.goBack();
          }
        },
      },
    ]);
  };

  const selectedCategory = categories.find((c) => c.value === category);

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={styles.typeRow}>
        <Pressable
          style={[
            styles.typeButton,
            {
              backgroundColor: type === "expense" ? ChakraColors.error : theme.backgroundDefault,
              borderColor: ChakraColors.error,
            },
          ]}
          onPress={() => setType("expense")}
        >
          <Feather
            name="arrow-up-right"
            size={18}
            color={type === "expense" ? "#FFFFFF" : ChakraColors.error}
          />
          <ThemedText
            type="body"
            style={{
              color: type === "expense" ? "#FFFFFF" : ChakraColors.error,
              marginLeft: Spacing.sm,
              fontWeight: "600",
            }}
          >
            Expense
          </ThemedText>
        </Pressable>
        <Pressable
          style={[
            styles.typeButton,
            {
              backgroundColor: type === "income" ? ChakraColors.success : theme.backgroundDefault,
              borderColor: ChakraColors.success,
            },
          ]}
          onPress={() => setType("income")}
        >
          <Feather
            name="arrow-down-left"
            size={18}
            color={type === "income" ? "#FFFFFF" : ChakraColors.success}
          />
          <ThemedText
            type="body"
            style={{
              color: type === "income" ? "#FFFFFF" : ChakraColors.success,
              marginLeft: Spacing.sm,
              fontWeight: "600",
            }}
          >
            Income
          </ThemedText>
        </Pressable>
      </View>

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Amount
      </ThemedText>
      <View style={[styles.amountContainer, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
        <ThemedText type="h2" style={{ color: theme.textSecondary }}>
          $
        </ThemedText>
        <TextInput
          style={[styles.amountInput, { color: theme.text }]}
          placeholder="0.00"
          placeholderTextColor={theme.placeholder}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          autoFocus={!transactionId}
        />
      </View>

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Category
      </ThemedText>
      <View style={styles.categoriesGrid}>
        {categories.map((c) => (
          <Pressable
            key={c.value}
            style={[
              styles.categoryButton,
              {
                backgroundColor: category === c.value ? c.color : theme.backgroundDefault,
                borderColor: c.color,
              },
            ]}
            onPress={() => setCategory(c.value)}
          >
            <Feather
              name={c.icon}
              size={16}
              color={category === c.value ? "#FFFFFF" : c.color}
            />
            <ThemedText
              type="small"
              style={{
                color: category === c.value ? "#FFFFFF" : theme.text,
                marginLeft: Spacing.xs,
              }}
            >
              {c.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Platform
      </ThemedText>
      <View style={styles.platformRow}>
        {platforms.map((p) => (
          <Pressable
            key={p.value}
            style={[
              styles.platformButton,
              {
                backgroundColor: platform === p.value ? ChakraColors.primary : theme.backgroundDefault,
                borderColor: ChakraColors.primary,
              },
            ]}
            onPress={() => setPlatform(p.value)}
          >
            <ThemedText
              type="small"
              style={{
                color: platform === p.value ? "#FFFFFF" : theme.text,
                fontWeight: "600",
              }}
            >
              {p.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Description (Optional)
      </ThemedText>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
        ]}
        placeholder="What was this for?"
        placeholderTextColor={theme.placeholder}
        value={description}
        onChangeText={setDescription}
      />

      <View style={{ marginTop: Spacing["2xl"] }}>
        <Button onPress={handleSave} disabled={isLoading}>
          {isLoading ? "Saving..." : transactionId ? "Update" : "Add Transaction"}
        </Button>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  typeRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  label: {
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.xl,
    borderWidth: 1,
  },
  amountInput: {
    flex: 1,
    fontSize: 32,
    fontWeight: "700",
    marginLeft: Spacing.sm,
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  categoryButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  platformRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  platformButton: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
    borderWidth: 1,
  },
});
