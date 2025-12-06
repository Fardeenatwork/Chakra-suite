import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  FlatList,
  Pressable,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage } from "@/lib/storage";
import type { Task, Transaction, Habit } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface SearchResult {
  id: string;
  type: "task" | "transaction" | "habit" | "flow";
  title: string;
  subtitle?: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    storage.recentSearches.getAll().then(setRecentSearches);
  }, []);

  const search = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    const q = searchQuery.toLowerCase();
    const searchResults: SearchResult[] = [];

    const [tasks, transactions, habits, flows] = await Promise.all([
      storage.tasks.getAll(),
      storage.transactions.getAll(),
      storage.habits.getAll(),
      storage.flows.getAll(),
    ]);

    tasks.forEach((task) => {
      if (task.title.toLowerCase().includes(q) || task.description?.toLowerCase().includes(q)) {
        searchResults.push({
          id: task.id,
          type: "task",
          title: task.title,
          subtitle: task.completed ? "Completed" : "Pending",
          icon: "check-square",
          color: ChakraColors.primary,
        });
      }
    });

    transactions.forEach((t) => {
      if (t.description?.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) {
        searchResults.push({
          id: t.id,
          type: "transaction",
          title: t.description || t.category,
          subtitle: `${t.type === "expense" ? "-" : "+"}$${t.amount.toFixed(2)}`,
          icon: "credit-card",
          color: ChakraColors.secondary,
        });
      }
    });

    habits.forEach((h) => {
      if (h.name.toLowerCase().includes(q)) {
        searchResults.push({
          id: h.id,
          type: "habit",
          title: h.name,
          subtitle: `${h.streak} day streak`,
          icon: "target",
          color: ChakraColors.success,
        });
      }
    });

    flows.forEach((f) => {
      if (f.name.toLowerCase().includes(q) || f.description?.toLowerCase().includes(q)) {
        searchResults.push({
          id: f.id,
          type: "flow",
          title: f.name,
          subtitle: f.enabled ? "Active" : "Inactive",
          icon: "zap",
          color: ChakraColors.warning,
        });
      }
    });

    setResults(searchResults);
    setIsSearching(false);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => search(query), 300);
    return () => clearTimeout(timeout);
  }, [query, search]);

  const handleSearch = async () => {
    if (query.trim()) {
      await storage.recentSearches.add(query.trim());
      const updated = await storage.recentSearches.getAll();
      setRecentSearches(updated);
    }
  };

  const handleResultPress = (result: SearchResult) => {
    switch (result.type) {
      case "task":
        navigation.navigate("TaskModal", { taskId: result.id });
        break;
      case "transaction":
        navigation.navigate("TransactionModal", { transactionId: result.id });
        break;
      case "flow":
        navigation.navigate("FlowBuilderModal", { flowId: result.id });
        break;
    }
  };

  const handleClearRecent = async () => {
    await storage.recentSearches.clear();
    setRecentSearches([]);
  };

  const renderResult = ({ item }: { item: SearchResult }) => (
    <Pressable
      style={({ pressed }) => [
        styles.resultItem,
        { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
      ]}
      onPress={() => handleResultPress(item)}
    >
      <View style={[styles.resultIcon, { backgroundColor: item.color + "20" }]}>
        <Feather name={item.icon} size={20} color={item.color} />
      </View>
      <View style={styles.resultContent}>
        <ThemedText type="body" numberOfLines={1}>
          {item.title}
        </ThemedText>
        {item.subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {item.subtitle}
          </ThemedText>
        ) : null}
      </View>
      <Feather name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View style={[styles.searchContainer, { paddingTop: insets.top + Spacing.lg }]}>
        <View
          style={[
            styles.searchBar,
            { backgroundColor: theme.backgroundDefault, borderColor: query ? ChakraColors.primary : theme.border },
          ]}
        >
          <Feather
            name="search"
            size={20}
            color={query ? ChakraColors.primary : theme.textSecondary}
          />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search across all apps..."
            placeholderTextColor={theme.placeholder}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => setQuery("")}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!query ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: Spacing.lg,
            paddingBottom: tabBarHeight + Spacing.xl,
          }}
        >
          {recentSearches.length > 0 ? (
            <>
              <View style={styles.sectionHeader}>
                <ThemedText type="h4">Recent Searches</ThemedText>
                <Pressable onPress={handleClearRecent}>
                  <ThemedText type="small" style={{ color: ChakraColors.primary }}>
                    Clear
                  </ThemedText>
                </Pressable>
              </View>
              <View style={styles.chipsContainer}>
                {recentSearches.map((s, i) => (
                  <Pressable
                    key={i}
                    style={[styles.chip, { backgroundColor: theme.backgroundDefault }]}
                    onPress={() => setQuery(s)}
                  >
                    <Feather name="clock" size={14} color={theme.textSecondary} />
                    <ThemedText type="small" style={{ marginLeft: Spacing.xs }}>
                      {s}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          <ThemedText type="h4" style={styles.sectionTitle}>
            Quick Access
          </ThemedText>
          <View style={styles.quickAccessGrid}>
            {[
              { icon: "clipboard", label: "Tasks", color: ChakraColors.primary },
              { icon: "credit-card", label: "Transactions", color: ChakraColors.secondary },
              { icon: "zap", label: "Flows", color: ChakraColors.warning },
              { icon: "activity", label: "Habits", color: ChakraColors.success },
            ].map((item) => (
              <Pressable
                key={item.label}
                style={[styles.quickAccessItem, { backgroundColor: theme.backgroundDefault }]}
              >
                <View style={[styles.quickAccessIcon, { backgroundColor: item.color + "20" }]}>
                  <Feather name={item.icon as any} size={24} color={item.color} />
                </View>
                <ThemedText type="small">{item.label}</ThemedText>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={results}
          renderItem={renderResult}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          contentContainerStyle={{
            paddingHorizontal: Spacing.lg,
            paddingBottom: tabBarHeight + Spacing.xl,
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="search" size={48} color={theme.textSecondary} />
              <ThemedText
                type="body"
                style={[styles.emptyText, { color: theme.textSecondary }]}
              >
                {isSearching ? "Searching..." : "No results found"}
              </ThemedText>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    borderWidth: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: Spacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  quickAccessGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  quickAccessItem: {
    width: "47%",
    alignItems: "center",
    padding: Spacing.xl,
    borderRadius: BorderRadius.md,
  },
  quickAccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  resultContent: {
    flex: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
  },
  emptyText: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
});
