import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  ScrollView,
  Pressable,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { StatsCard } from "@/components/StatsCard";
import { ProjectCard } from "@/components/ProjectCard";
import { TaskItem } from "@/components/TaskItem";
import { FAB } from "@/components/FAB";
import { IconButton } from "@/components/IconButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { Task, Project } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import type { WorkspaceStackParamList } from "@/navigation/WorkspaceStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList & WorkspaceStackParamList>;

const defaultProjects: Project[] = [
  { id: "personal", name: "Personal", color: ChakraColors.primary, icon: "user", createdAt: new Date().toISOString() },
  { id: "work", name: "Work", color: ChakraColors.secondary, icon: "briefcase", createdAt: new Date().toISOString() },
  { id: "health", name: "Health", color: ChakraColors.success, icon: "heart", createdAt: new Date().toISOString() },
];

export default function WorkspaceScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const [loadedTasks, loadedProjects] = await Promise.all([
      storage.tasks.getAll(),
      storage.projects.getAll(),
    ]);
    setTasks(loadedTasks);
    setProjects(loadedProjects.length > 0 ? loadedProjects : defaultProjects);
    if (loadedProjects.length === 0) {
      await storage.projects.save(defaultProjects);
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

  const handleToggleTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      await storage.tasks.update(taskId, { completed: !task.completed });
      await loadData();
    }
  };

  const getTaskCountForProject = (projectId: string) => {
    return tasks.filter((t) => t.projectId === projectId && !t.completed).length;
  };

  const todaysTasks = tasks.filter((t) => {
    if (t.completed) return false;
    if (!t.dueDate) return true;
    const dueDate = new Date(t.dueDate);
    const today = new Date();
    return dueDate <= today;
  });

  const completedToday = tasks.filter((t) => {
    if (!t.completed) return false;
    const updated = new Date(t.updatedAt);
    const today = new Date();
    return updated.toDateString() === today.toDateString();
  }).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        style={styles.scrollView}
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
        <View style={styles.statsRow}>
          <StatsCard
            icon="check-circle"
            label="Completed"
            value={completedToday}
            color={ChakraColors.success}
          />
          <View style={{ width: Spacing.md }} />
          <StatsCard
            icon="clock"
            label="Pending"
            value={todaysTasks.length}
            color={ChakraColors.warning}
          />
          <View style={{ width: Spacing.md }} />
          <StatsCard
            icon="folder"
            label="Projects"
            value={projects.length}
            color={ChakraColors.primary}
          />
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText type="h3">Project Spaces</ThemedText>
          <IconButton
            name="plus"
            size={20}
            color={ChakraColors.primary}
            onPress={() => {}}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.projectsContainer}
        >
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              taskCount={getTaskCountForProject(project.id)}
              onPress={() => {}}
            />
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <ThemedText type="h3">Today's Tasks</ThemedText>
          <View style={styles.headerActions}>
            <IconButton
              name="clipboard"
              size={20}
              color={ChakraColors.primary}
              onPress={() => navigation.navigate("ClipboardModal")}
            />
            <IconButton
              name="calendar"
              size={20}
              color={ChakraColors.primary}
              onPress={() => navigation.navigate("Calendar")}
            />
          </View>
        </View>

        {todaysTasks.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.backgroundDefault }]}>
            <Feather name="check-circle" size={48} color={theme.textSecondary} />
            <ThemedText
              type="body"
              style={[styles.emptyText, { color: theme.textSecondary }]}
            >
              All caught up! Add a new task to get started.
            </ThemedText>
          </View>
        ) : (
          todaysTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onPress={() => navigation.navigate("TaskModal", { taskId: task.id })}
              onToggleComplete={() => handleToggleTask(task.id)}
            />
          ))
        )}
      </ScrollView>

      <FAB
        icon="plus"
        onPress={() => navigation.navigate("TaskModal", {})}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  statsRow: {
    flexDirection: "row",
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
    marginTop: Spacing.lg,
  },
  headerActions: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  projectsContainer: {
    paddingVertical: Spacing.sm,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing["2xl"],
    borderRadius: 16,
  },
  emptyText: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
});
