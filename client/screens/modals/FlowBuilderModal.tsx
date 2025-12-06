import { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { Flow, FlowStep, FlowTrigger, FlowAction } from "@/types";

type FlowBuilderParams = {
  flowId?: string;
  templateId?: string;
};

const TRIGGERS: { type: FlowTrigger; name: string; icon: keyof typeof Feather.glyphMap; description: string }[] = [
  { type: "time", name: "Time", icon: "clock", description: "Trigger at a specific time" },
  { type: "location", name: "Location", icon: "map-pin", description: "Trigger when entering/leaving a location" },
  { type: "battery", name: "Battery", icon: "battery", description: "Trigger at battery level" },
  { type: "app_open", name: "App Open", icon: "smartphone", description: "Trigger when opening an app" },
  { type: "manual", name: "Manual", icon: "play", description: "Trigger manually" },
];

const ACTIONS: { type: FlowAction; name: string; icon: keyof typeof Feather.glyphMap; description: string }[] = [
  { type: "notification", name: "Send Notification", icon: "bell", description: "Show a notification" },
  { type: "toggle_dnd", name: "Toggle DND", icon: "moon", description: "Turn Do Not Disturb on/off" },
  { type: "set_reminder", name: "Set Reminder", icon: "calendar", description: "Create a reminder" },
  { type: "log_habit", name: "Log Habit", icon: "check-circle", description: "Mark a habit as done" },
  { type: "start_pomodoro", name: "Start Pomodoro", icon: "target", description: "Begin a focus session" },
];

const FLOW_TEMPLATES: Omit<Flow, "id" | "createdAt" | "updatedAt">[] = [
  {
    name: "Morning Routine",
    description: "Start your day right",
    enabled: true,
    template: true,
    steps: [
      { id: "1", type: "trigger", trigger: "time", config: { time: "07:00" } },
      { id: "2", type: "action", action: "notification", config: { title: "Good morning!" } },
      { id: "3", type: "action", action: "log_habit", config: { habitName: "Wake up early" } },
    ],
  },
  {
    name: "Focus Mode",
    description: "Deep work without distractions",
    enabled: true,
    template: true,
    steps: [
      { id: "1", type: "trigger", trigger: "manual" },
      { id: "2", type: "action", action: "toggle_dnd", config: { enabled: true } },
      { id: "3", type: "action", action: "start_pomodoro", config: { duration: 25 } },
    ],
  },
  {
    name: "Low Battery",
    description: "Save power when battery is low",
    enabled: true,
    template: true,
    steps: [
      { id: "1", type: "trigger", trigger: "battery", config: { level: 20 } },
      { id: "2", type: "action", action: "notification", config: { title: "Battery Low", body: "Consider charging" } },
    ],
  },
];

export default function FlowBuilderModal() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: FlowBuilderParams }, "params">>();

  const flowId = route.params?.flowId;
  const templateId = route.params?.templateId;

  const [flowName, setFlowName] = useState("");
  const [flowDescription, setFlowDescription] = useState("");
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [showTriggerPicker, setShowTriggerPicker] = useState(false);
  const [showActionPicker, setShowActionPicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const loadFlow = useCallback(async () => {
    if (flowId) {
      const flows = await storage.flows.getAll();
      const flow = flows.find((f) => f.id === flowId);
      if (flow) {
        setFlowName(flow.name);
        setFlowDescription(flow.description || "");
        setSteps(flow.steps);
      }
    } else if (templateId) {
      const templateIndex = parseInt(templateId, 10);
      if (templateIndex >= 0 && templateIndex < FLOW_TEMPLATES.length) {
        const template = FLOW_TEMPLATES[templateIndex];
        setFlowName(template.name);
        setFlowDescription(template.description || "");
        setSteps(template.steps.map((s) => ({ ...s, id: generateId() })));
      }
    }
  }, [flowId, templateId]);

  useEffect(() => {
    loadFlow();
  }, [loadFlow]);

  const addTrigger = (triggerType: FlowTrigger) => {
    const newStep: FlowStep = {
      id: generateId(),
      type: "trigger",
      trigger: triggerType,
      config: {},
    };
    setSteps([newStep, ...steps.filter((s) => s.type !== "trigger")]);
    setShowTriggerPicker(false);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const addAction = (actionType: FlowAction) => {
    const newStep: FlowStep = {
      id: generateId(),
      type: "action",
      action: actionType,
      config: {},
    };
    setSteps([...steps, newStep]);
    setShowActionPicker(false);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const removeStep = (stepId: string) => {
    setSteps(steps.filter((s) => s.id !== stepId));
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSave = async () => {
    if (!flowName.trim()) {
      Alert.alert("Error", "Please enter a flow name.");
      return;
    }

    if (steps.filter((s) => s.type === "trigger").length === 0) {
      Alert.alert("Error", "Please add a trigger.");
      return;
    }

    if (steps.filter((s) => s.type === "action").length === 0) {
      Alert.alert("Error", "Please add at least one action.");
      return;
    }

    setIsLoading(true);

    try {
      const now = new Date().toISOString();
      if (flowId) {
        await storage.flows.update(flowId, {
          name: flowName.trim(),
          description: flowDescription.trim() || undefined,
          steps,
        });
      } else {
        const newFlow: Flow = {
          id: generateId(),
          name: flowName.trim(),
          description: flowDescription.trim() || undefined,
          enabled: true,
          steps,
          templateId: templateId || undefined,
          createdAt: now,
          updatedAt: now,
        };
        await storage.flows.add(newFlow);
      }

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "Failed to save flow.");
    } finally {
      setIsLoading(false);
    }
  };

  const triggerStep = steps.find((s) => s.type === "trigger");
  const actionSteps = steps.filter((s) => s.type === "action");

  const getTriggerInfo = (trigger?: FlowTrigger) => {
    return TRIGGERS.find((t) => t.type === trigger);
  };

  const getActionInfo = (action?: FlowAction) => {
    return ACTIONS.find((a) => a.type === action);
  };

  const renderStepCard = (step: FlowStep, index: number) => {
    const isTrigger = step.type === "trigger";
    const info = isTrigger ? getTriggerInfo(step.trigger) : getActionInfo(step.action);
    const color = isTrigger ? ChakraColors.secondary : ChakraColors.primary;

    return (
      <View key={step.id} style={styles.stepWrapper}>
        {index > 0 ? (
          <View style={styles.connector}>
            <View style={[styles.connectorLine, { backgroundColor: theme.border }]} />
            <Feather name="chevron-down" size={16} color={theme.textSecondary} />
          </View>
        ) : null}
        <Card elevation={1} style={styles.stepCard}>
          <View style={styles.stepHeader}>
            <View style={[styles.stepIcon, { backgroundColor: color + "20" }]}>
              <Feather name={info?.icon || "circle"} size={18} color={color} />
            </View>
            <View style={styles.stepContent}>
              <ThemedText type="caption" style={{ color }}>
                {isTrigger ? "WHEN" : `THEN (${actionSteps.indexOf(step) + 1})`}
              </ThemedText>
              <ThemedText type="h4">{info?.name || "Unknown"}</ThemedText>
            </View>
            <Pressable onPress={() => removeStep(step.id)} hitSlop={10}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </Pressable>
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
            {info?.description}
          </ThemedText>
        </Card>
      </View>
    );
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollViewCompat
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl + 80,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <ThemedText type="h2" style={{ marginBottom: Spacing.xl }}>
          {flowId ? "Edit Flow" : "Create Flow"}
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={styles.inputLabel}>
            FLOW NAME
          </ThemedText>
          <TextInput
            value={flowName}
            onChangeText={setFlowName}
            placeholder="e.g., Morning Routine"
            placeholderTextColor={theme.placeholder}
            style={[
              styles.input,
              { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
            ]}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={styles.inputLabel}>
            DESCRIPTION (OPTIONAL)
          </ThemedText>
          <TextInput
            value={flowDescription}
            onChangeText={setFlowDescription}
            placeholder="What does this flow do?"
            placeholderTextColor={theme.placeholder}
            multiline
            style={[
              styles.input,
              styles.textArea,
              { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
            ]}
          />
        </View>

        <View style={styles.stepsSection}>
          <ThemedText type="h3" style={{ marginBottom: Spacing.md }}>
            Flow Steps
          </ThemedText>

          {triggerStep ? (
            renderStepCard(triggerStep, 0)
          ) : (
            <Pressable
              onPress={() => setShowTriggerPicker(true)}
              style={[styles.addStepButton, { borderColor: ChakraColors.secondary }]}
            >
              <Feather name="zap" size={20} color={ChakraColors.secondary} />
              <ThemedText type="body" style={{ color: ChakraColors.secondary, marginLeft: Spacing.sm }}>
                Add Trigger
              </ThemedText>
            </Pressable>
          )}

          {actionSteps.map((step, i) =>
            renderStepCard(step, triggerStep ? i + 1 : i)
          )}

          <Pressable
            onPress={() => setShowActionPicker(true)}
            style={[styles.addStepButton, { borderColor: ChakraColors.primary, marginTop: Spacing.md }]}
          >
            <Feather name="plus" size={20} color={ChakraColors.primary} />
            <ThemedText type="body" style={{ color: ChakraColors.primary, marginLeft: Spacing.sm }}>
              Add Action
            </ThemedText>
          </Pressable>
        </View>

        {showTriggerPicker ? (
          <View style={[styles.picker, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.pickerHeader}>
              <ThemedText type="h4">Select Trigger</ThemedText>
              <Pressable onPress={() => setShowTriggerPicker(false)}>
                <Feather name="x" size={20} color={theme.text} />
              </Pressable>
            </View>
            {TRIGGERS.map((trigger) => (
              <Pressable
                key={trigger.type}
                onPress={() => addTrigger(trigger.type)}
                style={[styles.pickerItem, { borderBottomColor: theme.border }]}
              >
                <View style={[styles.pickerIcon, { backgroundColor: ChakraColors.secondary + "20" }]}>
                  <Feather name={trigger.icon} size={18} color={ChakraColors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText type="body">{trigger.name}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {trigger.description}
                  </ThemedText>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}

        {showActionPicker ? (
          <View style={[styles.picker, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.pickerHeader}>
              <ThemedText type="h4">Select Action</ThemedText>
              <Pressable onPress={() => setShowActionPicker(false)}>
                <Feather name="x" size={20} color={theme.text} />
              </Pressable>
            </View>
            {ACTIONS.map((action) => (
              <Pressable
                key={action.type}
                onPress={() => addAction(action.type)}
                style={[styles.pickerItem, { borderBottomColor: theme.border }]}
              >
                <View style={[styles.pickerIcon, { backgroundColor: ChakraColors.primary + "20" }]}>
                  <Feather name={action.icon} size={18} color={ChakraColors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText type="body">{action.name}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {action.description}
                  </ThemedText>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          { backgroundColor: theme.backgroundRoot, paddingBottom: insets.bottom + Spacing.lg },
        ]}
      >
        <Pressable
          onPress={handleSave}
          disabled={isLoading}
          style={[
            styles.saveButton,
            { backgroundColor: ChakraColors.primary, opacity: isLoading ? 0.6 : 1 },
          ]}
        >
          <Feather name="check" size={20} color="#FFFFFF" />
          <ThemedText type="body" style={{ color: "#FFFFFF", marginLeft: Spacing.sm, fontWeight: "600" }}>
            {isLoading ? "Saving..." : flowId ? "Update Flow" : "Create Flow"}
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  inputLabel: {
    marginBottom: Spacing.xs,
    opacity: 0.7,
  },
  input: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    paddingTop: Spacing.md,
    textAlignVertical: "top",
  },
  stepsSection: {
    marginTop: Spacing.lg,
  },
  stepWrapper: {
    marginBottom: Spacing.sm,
  },
  connector: {
    alignItems: "center",
    marginVertical: Spacing.xs,
  },
  connectorLine: {
    width: 2,
    height: 16,
    marginBottom: 2,
  },
  stepCard: {
    padding: Spacing.lg,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  stepContent: {
    flex: 1,
  },
  addStepButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: BorderRadius.md,
  },
  picker: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  pickerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.md,
  },
});
