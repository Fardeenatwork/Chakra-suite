import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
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
import type { Task, Priority, Project } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type TaskModalRouteProp = RouteProp<RootStackParamList, "TaskModal">;

const priorities: { value: Priority; label: string; color: string }[] = [
  { value: "high", label: "High", color: ChakraColors.error },
  { value: "medium", label: "Medium", color: ChakraColors.warning },
  { value: "low", label: "Low", color: ChakraColors.success },
];

export default function TaskModal() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<TaskModalRouteProp>();
  const taskId = route.params?.taskId;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [projectId, setProjectId] = useState<string | undefined>();
  const [dueDate, setDueDate] = useState<string | undefined>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const loadedProjects = await storage.projects.getAll();
      setProjects(loadedProjects);

      if (taskId) {
        const tasks = await storage.tasks.getAll();
        const task = tasks.find((t) => t.id === taskId);
        if (task) {
          setTitle(task.title);
          setDescription(task.description || "");
          setPriority(task.priority);
          setProjectId(task.projectId);
          setDueDate(task.dueDate);
        }
      }
    };
    loadData();
  }, [taskId]);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: taskId ? "Edit Task" : "New Task",
      headerRight: () =>
        taskId ? (
          <Pressable onPress={handleDelete} style={{ padding: Spacing.sm }}>
            <Feather name="trash-2" size={20} color={ChakraColors.error} />
          </Pressable>
        ) : null,
    });
  }, [navigation, taskId]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a task title");
      return;
    }

    setIsLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      if (taskId) {
        await storage.tasks.update(taskId, {
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          projectId,
          dueDate,
        });
      } else {
        const newTask: Task = {
          id: generateId(),
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          projectId,
          dueDate,
          completed: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await storage.tasks.add(newTask);
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "Failed to save task");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Task", "Are you sure you want to delete this task?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (taskId) {
            await storage.tasks.delete(taskId);
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            navigation.goBack();
          }
        },
      },
    ]);
  };

  const setDueDateOption = (option: "today" | "tomorrow" | "week" | "clear") => {
    const now = new Date();
    switch (option) {
      case "today":
        setDueDate(now.toISOString().split("T")[0]);
        break;
      case "tomorrow":
        now.setDate(now.getDate() + 1);
        setDueDate(now.toISOString().split("T")[0]);
        break;
      case "week":
        now.setDate(now.getDate() + 7);
        setDueDate(now.toISOString().split("T")[0]);
        break;
      case "clear":
        setDueDate(undefined);
        break;
    }
  };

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
      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Title
      </ThemedText>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
        ]}
        placeholder="What needs to be done?"
        placeholderTextColor={theme.placeholder}
        value={title}
        onChangeText={setTitle}
        autoFocus={!taskId}
      />

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Description
      </ThemedText>
      <TextInput
        style={[
          styles.input,
          styles.textArea,
          { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
        ]}
        placeholder="Add more details..."
        placeholderTextColor={theme.placeholder}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Priority
      </ThemedText>
      <View style={styles.priorityRow}>
        {priorities.map((p) => (
          <Pressable
            key={p.value}
            style={[
              styles.priorityButton,
              {
                backgroundColor: priority === p.value ? p.color : theme.backgroundDefault,
                borderColor: p.color,
              },
            ]}
            onPress={() => setPriority(p.value)}
          >
            <ThemedText
              type="small"
              style={{ color: priority === p.value ? "#FFFFFF" : p.color, fontWeight: "600" }}
            >
              {p.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Project
      </ThemedText>
      <View style={styles.projectRow}>
        <Pressable
          style={[
            styles.projectButton,
            {
              backgroundColor: !projectId ? ChakraColors.primary : theme.backgroundDefault,
              borderColor: ChakraColors.primary,
            },
          ]}
          onPress={() => setProjectId(undefined)}
        >
          <ThemedText
            type="small"
            style={{ color: !projectId ? "#FFFFFF" : theme.text }}
          >
            None
          </ThemedText>
        </Pressable>
        {projects.map((p) => (
          <Pressable
            key={p.id}
            style={[
              styles.projectButton,
              {
                backgroundColor: projectId === p.id ? p.color : theme.backgroundDefault,
                borderColor: p.color,
              },
            ]}
            onPress={() => setProjectId(p.id)}
          >
            <Feather
              name={p.icon as any}
              size={14}
              color={projectId === p.id ? "#FFFFFF" : p.color}
              style={{ marginRight: 4 }}
            />
            <ThemedText
              type="small"
              style={{ color: projectId === p.id ? "#FFFFFF" : theme.text }}
            >
              {p.name}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
        Due Date
      </ThemedText>
      <View style={styles.dueDateRow}>
        {[
          { key: "today", label: "Today" },
          { key: "tomorrow", label: "Tomorrow" },
          { key: "week", label: "Next Week" },
        ].map((option) => (
          <Pressable
            key={option.key}
            style={[
              styles.dueDateButton,
              {
                backgroundColor: theme.backgroundDefault,
                borderColor: theme.border,
              },
            ]}
            onPress={() => setDueDateOption(option.key as any)}
          >
            <ThemedText type="small">{option.label}</ThemedText>
          </Pressable>
        ))}
      </View>
      {dueDate ? (
        <View style={styles.selectedDate}>
          <Feather name="calendar" size={16} color={ChakraColors.primary} />
          <ThemedText type="body" style={{ marginLeft: Spacing.sm, flex: 1 }}>
            {new Date(dueDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </ThemedText>
          <Pressable onPress={() => setDueDateOption("clear")}>
            <Feather name="x" size={20} color={theme.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      <View style={{ marginTop: Spacing["2xl"] }}>
        <Button onPress={handleSave} disabled={isLoading}>
          {isLoading ? "Saving..." : taskId ? "Update Task" : "Create Task"}
        </Button>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
    borderWidth: 1,
  },
  textArea: {
    height: 100,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  priorityRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  priorityButton: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  projectRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  projectButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  dueDateRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  dueDateButton: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  selectedDate: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.md,
    padding: Spacing.md,
  },
});
