import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { FAB } from "@/components/FAB";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { Flow } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const flowTemplates: Flow[] = [
  {
    id: "template-morning",
    name: "Morning Routine",
    description: "Start your day with focus",
    enabled: false,
    template: true,
    steps: [
      { id: "1", type: "trigger", trigger: "time", config: { time: "07:00" } },
      { id: "2", type: "action", action: "notification", config: { message: "Time to wake up!" } },
      { id: "3", type: "action", action: "start_pomodoro", config: { duration: 25 } },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "template-work",
    name: "Work Mode",
    description: "Focus time with DND",
    enabled: false,
    template: true,
    steps: [
      { id: "1", type: "trigger", trigger: "manual" },
      { id: "2", type: "action", action: "toggle_dnd", config: { enabled: true } },
      { id: "3", type: "action", action: "start_pomodoro", config: { duration: 50 } },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "template-sleep",
    name: "Sleep Mode",
    description: "Wind down for the night",
    enabled: false,
    template: true,
    steps: [
      { id: "1", type: "trigger", trigger: "time", config: { time: "22:00" } },
      { id: "2", type: "action", action: "toggle_dnd", config: { enabled: true } },
      { id: "3", type: "action", action: "notification", config: { message: "Time to sleep!" } },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export default function FlowsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();

  const [flows, setFlows] = useState<Flow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const loadedFlows = await storage.flows.getAll();
    setFlows(loadedFlows);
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

  const handleToggleFlow = async (flowId: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const flow = flows.find((f) => f.id === flowId);
    if (flow) {
      await storage.flows.update(flowId, { enabled: !flow.enabled });
      await loadData();
    }
  };

  const handleUseTemplate = async (template: Flow) => {
    const newFlow: Flow = {
      ...template,
      id: generateId(),
      template: false,
      templateId: template.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await storage.flows.add(newFlow);
    await loadData();
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const activeFlows = flows.filter((f) => f.enabled);
  const inactiveFlows = flows.filter((f) => !f.enabled);

  const getFlowIcon = (flow: Flow): keyof typeof Feather.glyphMap => {
    if (flow.templateId === "template-morning" || flow.id === "template-morning") return "sun";
    if (flow.templateId === "template-work" || flow.id === "template-work") return "briefcase";
    if (flow.templateId === "template-sleep" || flow.id === "template-sleep") return "moon";
    return "zap";
  };

  const getFlowColor = (flow: Flow): string => {
    if (flow.templateId === "template-morning" || flow.id === "template-morning") return ChakraColors.warning;
    if (flow.templateId === "template-work" || flow.id === "template-work") return ChakraColors.primary;
    if (flow.templateId === "template-sleep" || flow.id === "template-sleep") return ChakraColors.secondary;
    return ChakraColors.accent;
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
        {activeFlows.length > 0 ? (
          <>
            <ThemedText type="h3" style={styles.sectionTitle}>
              Active Routines
            </ThemedText>
            {activeFlows.map((flow) => (
              <Pressable
                key={flow.id}
                style={({ pressed }) => [
                  styles.flowItem,
                  { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => navigation.navigate("FlowBuilderModal", { flowId: flow.id })}
              >
                <View style={[styles.flowIcon, { backgroundColor: getFlowColor(flow) + "20" }]}>
                  <Feather name={getFlowIcon(flow)} size={20} color={getFlowColor(flow)} />
                </View>
                <View style={styles.flowContent}>
                  <ThemedText type="body">{flow.name}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {flow.description || `${flow.steps.length} steps`}
                  </ThemedText>
                </View>
                <Switch
                  value={flow.enabled}
                  onValueChange={() => handleToggleFlow(flow.id)}
                  trackColor={{ false: theme.border, true: ChakraColors.primary + "80" }}
                  thumbColor={flow.enabled ? ChakraColors.primary : "#FFFFFF"}
                />
              </Pressable>
            ))}
          </>
        ) : null}

        <ThemedText type="h3" style={styles.sectionTitle}>
          Templates
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.templatesContainer}
        >
          {flowTemplates.map((template) => (
            <Pressable
              key={template.id}
              style={({ pressed }) => [
                styles.templateCard,
                { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={() => handleUseTemplate(template)}
            >
              <View style={[styles.templateIcon, { backgroundColor: getFlowColor(template) + "20" }]}>
                <Feather name={getFlowIcon(template)} size={24} color={getFlowColor(template)} />
              </View>
              <ThemedText type="h4" style={{ marginTop: Spacing.md }}>
                {template.name}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
                {template.description}
              </ThemedText>
              <View style={styles.templateFooter}>
                <Feather name="plus" size={16} color={ChakraColors.primary} />
                <ThemedText type="small" style={{ color: ChakraColors.primary, marginLeft: Spacing.xs }}>
                  Use Template
                </ThemedText>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        {inactiveFlows.length > 0 ? (
          <>
            <ThemedText type="h3" style={styles.sectionTitle}>
              My Flows
            </ThemedText>
            {inactiveFlows.map((flow) => (
              <Pressable
                key={flow.id}
                style={({ pressed }) => [
                  styles.flowItem,
                  { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => navigation.navigate("FlowBuilderModal", { flowId: flow.id })}
              >
                <View style={[styles.flowIcon, { backgroundColor: getFlowColor(flow) + "20" }]}>
                  <Feather name={getFlowIcon(flow)} size={20} color={getFlowColor(flow)} />
                </View>
                <View style={styles.flowContent}>
                  <ThemedText type="body">{flow.name}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {flow.description || `${flow.steps.length} steps`}
                  </ThemedText>
                </View>
                <Switch
                  value={flow.enabled}
                  onValueChange={() => handleToggleFlow(flow.id)}
                  trackColor={{ false: theme.border, true: ChakraColors.primary + "80" }}
                  thumbColor={flow.enabled ? ChakraColors.primary : "#FFFFFF"}
                />
              </Pressable>
            ))}
          </>
        ) : flows.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.backgroundDefault }]}>
            <Feather name="zap" size={48} color={theme.textSecondary} />
            <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
              No flows yet. Use a template or create your own!
            </ThemedText>
          </View>
        ) : null}
      </ScrollView>

      <FAB icon="plus" onPress={() => navigation.navigate("FlowBuilderModal", {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  templatesContainer: {
    paddingVertical: Spacing.sm,
  },
  templateCard: {
    width: 160,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginRight: Spacing.md,
  },
  templateIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  templateFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
  },
  flowItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  flowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  flowContent: {
    flex: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing["2xl"],
    borderRadius: 16,
    marginTop: Spacing.xl,
  },
  emptyText: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
});
