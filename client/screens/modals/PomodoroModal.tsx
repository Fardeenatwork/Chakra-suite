import React, { useState, useEffect, useRef } from "react";
import { View, StyleSheet, Pressable, AppState } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  Easing,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { PomodoroSession } from "@/types";

type SessionType = "work" | "short_break" | "long_break";

const SESSION_DURATIONS: Record<SessionType, number> = {
  work: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
};

const SESSION_LABELS: Record<SessionType, string> = {
  work: "Focus Time",
  short_break: "Short Break",
  long_break: "Long Break",
};

const SESSION_COLORS: Record<SessionType, string> = {
  work: ChakraColors.primary,
  short_break: ChakraColors.success,
  long_break: ChakraColors.secondary,
};

export default function PomodoroModal() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();

  const [sessionType, setSessionType] = useState<SessionType>("work");
  const [timeRemaining, setTimeRemaining] = useState(SESSION_DURATIONS.work);
  const [isRunning, setIsRunning] = useState(false);
  const [pomodorosCompleted, setPomodorosCompleted] = useState(0);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    storage.pomodoroSessions.getTodayCompleted().then(setPomodorosCompleted);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && isRunning && startTimeRef.current > 0) {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        const newTime = Math.max(0, SESSION_DURATIONS[sessionType] - elapsed);
        setTimeRemaining(newTime);
      }
    });
    return () => subscription.remove();
  }, [isRunning, sessionType]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleSessionComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  useEffect(() => {
    const totalDuration = SESSION_DURATIONS[sessionType];
    const newProgress = 1 - timeRemaining / totalDuration;
    progress.value = withTiming(newProgress, { duration: 1000, easing: Easing.linear });
  }, [timeRemaining, sessionType]);

  const handleSessionComplete = async () => {
    setIsRunning(false);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (sessionType === "work") {
      const session: PomodoroSession = {
        id: generateId(),
        type: "work",
        duration: SESSION_DURATIONS.work,
        startedAt: new Date(startTimeRef.current).toISOString(),
        completedAt: new Date().toISOString(),
      };
      await storage.pomodoroSessions.add(session);
      const count = await storage.pomodoroSessions.getTodayCompleted();
      setPomodorosCompleted(count);

      if (count % 4 === 0) {
        setSessionType("long_break");
        setTimeRemaining(SESSION_DURATIONS.long_break);
      } else {
        setSessionType("short_break");
        setTimeRemaining(SESSION_DURATIONS.short_break);
      }
    } else {
      setSessionType("work");
      setTimeRemaining(SESSION_DURATIONS.work);
    }
  };

  const handleStartPause = () => {
    if (isRunning) {
      setIsRunning(false);
    } else {
      startTimeRef.current = Date.now() - (SESSION_DURATIONS[sessionType] - timeRemaining) * 1000;
      setIsRunning(true);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeRemaining(SESSION_DURATIONS[sessionType]);
    progress.value = withTiming(0, { duration: 300 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSkip = () => {
    handleSessionComplete();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const changeSessionType = (type: SessionType) => {
    if (isRunning) return;
    setSessionType(type);
    setTimeRemaining(SESSION_DURATIONS[type]);
    progress.value = withTiming(0, { duration: 300 });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const currentColor = SESSION_COLORS[sessionType];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.backgroundRoot,
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
    >
      <View style={styles.typeSelector}>
        {(["work", "short_break", "long_break"] as SessionType[]).map((type) => (
          <Pressable
            key={type}
            style={[
              styles.typeButton,
              {
                backgroundColor: sessionType === type ? SESSION_COLORS[type] : theme.backgroundDefault,
              },
            ]}
            onPress={() => changeSessionType(type)}
            disabled={isRunning}
          >
            <ThemedText
              type="small"
              style={{
                color: sessionType === type ? "#FFFFFF" : theme.text,
                fontWeight: "600",
              }}
            >
              {type === "work" ? "Focus" : type === "short_break" ? "Short" : "Long"}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <View style={styles.timerContainer}>
        <View style={[styles.timerCircle, { borderColor: currentColor + "30" }]}>
          <ThemedText style={[styles.timerText, { color: currentColor }]}>
            {formatTime(timeRemaining)}
          </ThemedText>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {SESSION_LABELS[sessionType]}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.progressContainer, { backgroundColor: theme.backgroundSecondary }]}>
        <Animated.View style={[styles.progressBar, { backgroundColor: currentColor }, progressStyle]} />
      </View>

      <View style={styles.controls}>
        <Pressable
          style={[styles.controlButton, { backgroundColor: theme.backgroundDefault }]}
          onPress={handleReset}
        >
          <Feather name="rotate-ccw" size={24} color={theme.text} />
        </Pressable>

        <Pressable
          style={[styles.mainButton, { backgroundColor: currentColor }]}
          onPress={handleStartPause}
        >
          <Feather name={isRunning ? "pause" : "play"} size={32} color="#FFFFFF" />
        </Pressable>

        <Pressable
          style={[styles.controlButton, { backgroundColor: theme.backgroundDefault }]}
          onPress={handleSkip}
        >
          <Feather name="skip-forward" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={[styles.statsCard, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.statItem}>
          <Feather name="zap" size={20} color={ChakraColors.warning} />
          <ThemedText type="h3" style={{ marginLeft: Spacing.sm }}>
            {pomodorosCompleted}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.sm }}>
            Pomodoros today
          </ThemedText>
        </View>
        <View style={styles.statItem}>
          <Feather name="clock" size={20} color={ChakraColors.primary} />
          <ThemedText type="h3" style={{ marginLeft: Spacing.sm }}>
            {pomodorosCompleted * 25}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.sm }}>
            Focus minutes
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  typeSelector: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing["2xl"],
  },
  typeButton: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  timerContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: Spacing["3xl"],
  },
  timerCircle: {
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  timerText: {
    fontSize: 56,
    fontWeight: "700",
    letterSpacing: -2,
  },
  progressContainer: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: Spacing["2xl"],
  },
  progressBar: {
    height: "100%",
    borderRadius: 3,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.xl,
    marginBottom: Spacing["2xl"],
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  mainButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  statsCard: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: Spacing.xl,
    borderRadius: BorderRadius.md,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
  },
});
