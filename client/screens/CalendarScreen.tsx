import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage } from "@/lib/storage";
import type { Task, CalendarEvent } from "@/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const [loadedTasks, loadedEvents] = await Promise.all([
      storage.tasks.getAll(),
      storage.calendarEvents.getAll(),
    ]);
    setTasks(loadedTasks);
    setEvents(loadedEvents);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    const days: (number | null)[] = [];
    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  };

  const navigateMonth = (direction: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (day: number) => {
    return (
      day === selectedDate.getDate() &&
      currentDate.getMonth() === selectedDate.getMonth() &&
      currentDate.getFullYear() === selectedDate.getFullYear()
    );
  };

  const getTasksForDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return tasks.filter((t) => t.dueDate?.startsWith(dateStr));
  };

  const selectedDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`;
  const selectedDateTasks = tasks.filter((t) => t.dueDate?.startsWith(selectedDateStr));
  const selectedDateEvents = events.filter((e) => e.date.startsWith(selectedDateStr));

  const days = getDaysInMonth(currentDate);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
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
      <View style={styles.header}>
        <Pressable onPress={() => navigateMonth(-1)} style={styles.navButton}>
          <Feather name="chevron-left" size={24} color={theme.text} />
        </Pressable>
        <ThemedText type="h3">
          {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
        </ThemedText>
        <Pressable onPress={() => navigateMonth(1)} style={styles.navButton}>
          <Feather name="chevron-right" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={styles.weekdaysRow}>
        {WEEKDAYS.map((day) => (
          <View key={day} style={styles.weekdayCell}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {day}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.daysGrid}>
        {days.map((day, index) => (
          <Pressable
            key={index}
            style={[
              styles.dayCell,
              day && isSelected(day) && { backgroundColor: ChakraColors.primary },
              day && isToday(day) && !isSelected(day) && { borderColor: ChakraColors.primary, borderWidth: 2 },
            ]}
            onPress={() => day && setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))}
            disabled={!day}
          >
            {day ? (
              <>
                <ThemedText
                  type="body"
                  style={[
                    styles.dayText,
                    isSelected(day) && { color: "#FFFFFF" },
                  ]}
                >
                  {day}
                </ThemedText>
                {getTasksForDate(day).length > 0 ? (
                  <View
                    style={[
                      styles.taskDot,
                      { backgroundColor: isSelected(day) ? "#FFFFFF" : ChakraColors.primary },
                    ]}
                  />
                ) : null}
              </>
            ) : null}
          </Pressable>
        ))}
      </View>

      <ThemedText type="h3" style={styles.sectionTitle}>
        {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
      </ThemedText>

      {selectedDateTasks.length === 0 && selectedDateEvents.length === 0 ? (
        <View style={[styles.emptyState, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="calendar" size={32} color={theme.textSecondary} />
          <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
            No events or tasks for this day
          </ThemedText>
        </View>
      ) : (
        <>
          {selectedDateTasks.map((task) => (
            <View
              key={task.id}
              style={[styles.eventItem, { backgroundColor: theme.backgroundDefault }]}
            >
              <View style={[styles.eventIndicator, { backgroundColor: ChakraColors.primary }]} />
              <View style={styles.eventContent}>
                <ThemedText type="body">{task.title}</ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Task • {task.priority} priority
                </ThemedText>
              </View>
            </View>
          ))}
          {selectedDateEvents.map((event) => (
            <View
              key={event.id}
              style={[styles.eventItem, { backgroundColor: theme.backgroundDefault }]}
            >
              <View style={[styles.eventIndicator, { backgroundColor: event.color || ChakraColors.secondary }]} />
              <View style={styles.eventContent}>
                <ThemedText type="body">{event.title}</ThemedText>
                {event.time ? (
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {event.time}
                  </ThemedText>
                ) : null}
              </View>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  navButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  weekdaysRow: {
    flexDirection: "row",
    marginBottom: Spacing.sm,
  },
  weekdayCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: Spacing.xl,
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BorderRadius.full,
  },
  dayText: {
    fontWeight: "500",
  },
  taskDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.md,
  },
  emptyText: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
  eventItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  eventIndicator: {
    width: 4,
    height: 32,
    borderRadius: 2,
    marginRight: Spacing.md,
  },
  eventContent: {
    flex: 1,
  },
});
