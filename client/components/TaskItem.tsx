import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import type { Task, Priority } from "@/types";

interface TaskItemProps {
  task: Task;
  onPress?: () => void;
  onToggleComplete?: () => void;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
  energyThreshold: 0.001,
};

const priorityColors: Record<Priority, string> = {
  high: ChakraColors.error,
  medium: ChakraColors.warning,
  low: ChakraColors.success,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TaskItem({ task, onPress, onToggleComplete }: TaskItemProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
  };

  const handleToggle = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggleComplete?.();
  };

  const formatDueDate = (date?: string) => {
    if (!date) return null;
    const d = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.container,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      <Pressable
        onPress={handleToggle}
        style={[
          styles.checkbox,
          {
            borderColor: task.completed
              ? ChakraColors.success
              : priorityColors[task.priority],
            backgroundColor: task.completed ? ChakraColors.success : "transparent",
          },
        ]}
      >
        {task.completed ? (
          <Feather name="check" size={14} color="#FFFFFF" />
        ) : null}
      </Pressable>
      <View style={styles.content}>
        <ThemedText
          type="body"
          numberOfLines={1}
          style={[
            styles.title,
            task.completed && { textDecorationLine: "line-through", opacity: 0.6 },
          ]}
        >
          {task.title}
        </ThemedText>
        {task.dueDate ? (
          <View style={styles.dueDateContainer}>
            <Feather
              name="calendar"
              size={12}
              color={theme.textSecondary}
              style={{ marginRight: 4 }}
            />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {formatDueDate(task.dueDate)}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View
        style={[
          styles.priorityIndicator,
          { backgroundColor: priorityColors[task.priority] },
        ]}
      />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  dueDateContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  priorityIndicator: {
    width: 4,
    height: 32,
    borderRadius: 2,
    marginLeft: Spacing.md,
  },
});
