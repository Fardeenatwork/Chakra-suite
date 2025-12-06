import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { Habit, DailyMetrics } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const defaultHabits: Habit[] = [
  { id: "h1", name: "Morning Meditation", icon: "sun", color: ChakraColors.warning, frequency: "daily", streak: 0, completedDates: [], createdAt: new Date().toISOString() },
  { id: "h2", name: "Exercise", icon: "activity", color: ChakraColors.success, frequency: "daily", streak: 0, completedDates: [], createdAt: new Date().toISOString() },
  { id: "h3", name: "Read 30 mins", icon: "book", color: ChakraColors.secondary, frequency: "daily", streak: 0, completedDates: [], createdAt: new Date().toISOString() },
  { id: "h4", name: "Journaling", icon: "edit-3", color: ChakraColors.accent, frequency: "daily", streak: 0, completedDates: [], createdAt: new Date().toISOString() },
];

export default function LifeScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const [habits, setHabits] = useState<Habit[]>([]);
  const [metrics, setMetrics] = useState<DailyMetrics | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const [loadedHabits, loadedMetrics, pomodorosCompleted, waterIntake] = await Promise.all([
      storage.habits.getAll(),
      storage.dailyMetrics.getToday(),
      storage.pomodoroSessions.getTodayCompleted(),
      storage.hydration.getTodayTotal(),
    ]);
    
    setHabits(loadedHabits.length > 0 ? loadedHabits : defaultHabits);
    setMetrics({
      ...loadedMetrics,
      pomodorosCompleted,
      waterIntake,
    });
    
    if (loadedHabits.length === 0) {
      await storage.habits.save(defaultHabits);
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

  const handleToggleHabit = async (habitId: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const today = new Date().toISOString().split("T")[0];
    await storage.habits.toggleComplete(habitId, today);
    await loadData();
  };

  const handleAddWater = async (amount: number) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await storage.hydration.add({
      id: generateId(),
      amount,
      timestamp: new Date().toISOString(),
    });
    const total = await storage.hydration.getTodayTotal();
    await storage.dailyMetrics.updateToday({ waterIntake: total });
    await loadData();
  };

  const today = new Date().toISOString().split("T")[0];

  const getMetricProgress = (current: number, goal: number) => {
    return Math.min((current / goal) * 100, 100);
  };

  const formatWater = (ml: number) => {
    if (ml >= 1000) return `${(ml / 1000).toFixed(1)}L`;
    return `${ml}ml`;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.metricIcon, { backgroundColor: ChakraColors.success + "20" }]}>
              <Feather name="activity" size={20} color={ChakraColors.success} />
            </View>
            <ThemedText type="h3">{metrics?.steps.toLocaleString() || 0}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Steps
            </ThemedText>
            <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: ChakraColors.success,
                    width: `${getMetricProgress(metrics?.steps || 0, metrics?.stepsGoal || 10000)}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={[styles.metricCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.metricIcon, { backgroundColor: ChakraColors.secondary + "20" }]}>
              <Feather name="droplet" size={20} color={ChakraColors.secondary} />
            </View>
            <ThemedText type="h3">{formatWater(metrics?.waterIntake || 0)}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Hydration
            </ThemedText>
            <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: ChakraColors.secondary,
                    width: `${getMetricProgress(metrics?.waterIntake || 0, metrics?.waterGoal || 2000)}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={[styles.metricCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.metricIcon, { backgroundColor: ChakraColors.primary + "20" }]}>
              <Feather name="clock" size={20} color={ChakraColors.primary} />
            </View>
            <ThemedText type="h3">{metrics?.pomodorosCompleted || 0}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Focus
            </ThemedText>
            <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: ChakraColors.primary,
                    width: `${getMetricProgress((metrics?.pomodorosCompleted || 0) * 25, metrics?.focusGoal || 120)}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.pomodoroCard,
            { backgroundColor: ChakraColors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
          onPress={() => navigation.navigate("PomodoroModal")}
        >
          <View style={styles.pomodoroContent}>
            <Feather name="play-circle" size={32} color="#FFFFFF" />
            <View style={styles.pomodoroText}>
              <ThemedText type="h3" style={{ color: "#FFFFFF" }}>
                Start Pomodoro
              </ThemedText>
              <ThemedText type="small" style={{ color: "rgba(255,255,255,0.8)" }}>
                25 min focus session
              </ThemedText>
            </View>
          </View>
          <Feather name="chevron-right" size={24} color="rgba(255,255,255,0.8)" />
        </Pressable>

        <View style={styles.sectionHeader}>
          <ThemedText type="h3">Quick Hydration</ThemedText>
        </View>
        <View style={styles.waterButtons}>
          {[250, 500, 750].map((amount) => (
            <Pressable
              key={amount}
              style={({ pressed }) => [
                styles.waterButton,
                { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={() => handleAddWater(amount)}
            >
              <Feather name="droplet" size={20} color={ChakraColors.secondary} />
              <ThemedText type="body" style={{ marginLeft: Spacing.sm }}>
                +{amount}ml
              </ThemedText>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText type="h3">Daily Habits</ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {habits.filter((h) => h.completedDates.includes(today)).length}/{habits.length} done
          </ThemedText>
        </View>
        {habits.map((habit) => {
          const isCompleted = habit.completedDates.includes(today);
          return (
            <Pressable
              key={habit.id}
              style={({ pressed }) => [
                styles.habitItem,
                { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={() => handleToggleHabit(habit.id)}
            >
              <View
                style={[
                  styles.habitCheckbox,
                  {
                    borderColor: isCompleted ? ChakraColors.success : habit.color,
                    backgroundColor: isCompleted ? ChakraColors.success : "transparent",
                  },
                ]}
              >
                {isCompleted ? <Feather name="check" size={16} color="#FFFFFF" /> : null}
              </View>
              <View style={styles.habitContent}>
                <ThemedText
                  type="body"
                  style={[isCompleted && { textDecorationLine: "line-through", opacity: 0.6 }]}
                >
                  {habit.name}
                </ThemedText>
                {habit.streak > 0 ? (
                  <View style={styles.streakBadge}>
                    <Feather name="zap" size={12} color={ChakraColors.warning} />
                    <ThemedText type="small" style={{ color: ChakraColors.warning, marginLeft: 2 }}>
                      {habit.streak} day streak
                    </ThemedText>
                  </View>
                ) : null}
              </View>
              <View style={[styles.habitIcon, { backgroundColor: habit.color + "20" }]}>
                <Feather name={habit.icon as any} size={18} color={habit.color} />
              </View>
            </Pressable>
          );
        })}

        {Platform.OS === "web" ? (
          <View style={[styles.webNotice, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="smartphone" size={20} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.sm, flex: 1 }}>
              Run in Expo Go for step counting and native features
            </ThemedText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  metricsRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  metricCard: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  progressBar: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    marginTop: Spacing.sm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  pomodoroCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  pomodoroContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  pomodoroText: {
    marginLeft: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  waterButtons: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  waterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  habitItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  habitCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  habitContent: {
    flex: 1,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  habitIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  webNotice: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xl,
  },
});
