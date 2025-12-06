import { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Switch,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage } from "@/lib/storage";
import type { UserSettings } from "@/types";

const AVATARS = [
  { id: 0, color: ChakraColors.primary, icon: "user" as const },
  { id: 1, color: ChakraColors.secondary, icon: "star" as const },
  { id: 2, color: ChakraColors.success, icon: "zap" as const },
  { id: 3, color: ChakraColors.accent, icon: "heart" as const },
  { id: 4, color: ChakraColors.warning, icon: "sun" as const },
  { id: 5, color: ChakraColors.error, icon: "target" as const },
];

const DEFAULT_SETTINGS: UserSettings = {
  displayName: "User",
  avatar: 0,
  notificationsEnabled: true,
  hydrationReminders: true,
  pomodoroNotifications: true,
  dailyStepsGoal: 10000,
  dailyWaterGoal: 2000,
  dailyFocusGoal: 120,
  pomodoroDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
};

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    const loaded = await storage.userSettings.get();
    setSettings(loaded);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const updateSetting = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      await storage.userSettings.save(settings);
      setHasChanges(false);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert("Saved", "Your settings have been saved.");
    } catch (error) {
      Alert.alert("Error", "Failed to save settings.");
    }
  };

  const handleResetData = () => {
    Alert.alert(
      "Reset All Data",
      "This will delete all your tasks, transactions, habits, and other data. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await storage.clearAll();
            if (Platform.OS !== "web") {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            }
            loadSettings();
            Alert.alert("Done", "All data has been reset.");
          },
        },
      ]
    );
  };

  const selectedAvatar = AVATARS.find((a) => a.id === settings.avatar) || AVATARS[0];

  const renderSection = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        {title}
      </ThemedText>
      <Card elevation={1} style={styles.sectionCard}>
        {children}
      </Card>
    </View>
  );

  const renderToggleRow = (
    label: string,
    description: string,
    value: boolean,
    onValueChange: (val: boolean) => void,
    icon: keyof typeof Feather.glyphMap
  ) => (
    <View style={[styles.settingRow, { borderBottomColor: theme.border }]}>
      <View style={[styles.settingIcon, { backgroundColor: ChakraColors.primary + "15" }]}>
        <Feather name={icon} size={18} color={ChakraColors.primary} />
      </View>
      <View style={styles.settingContent}>
        <ThemedText type="body">{label}</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {description}
        </ThemedText>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.backgroundTertiary, true: ChakraColors.primary + "60" }}
        thumbColor={value ? ChakraColors.primary : theme.backgroundSecondary}
      />
    </View>
  );

  const renderNumberInput = (
    label: string,
    unit: string,
    value: number,
    onChangeText: (text: string) => void,
    icon: keyof typeof Feather.glyphMap
  ) => (
    <View style={[styles.settingRow, { borderBottomColor: theme.border }]}>
      <View style={[styles.settingIcon, { backgroundColor: ChakraColors.secondary + "15" }]}>
        <Feather name={icon} size={18} color={ChakraColors.secondary} />
      </View>
      <View style={styles.settingContent}>
        <ThemedText type="body">{label}</ThemedText>
      </View>
      <View style={styles.numberInputWrapper}>
        <TextInput
          value={value.toString()}
          onChangeText={onChangeText}
          keyboardType="number-pad"
          style={[styles.numberInput, { backgroundColor: theme.backgroundSecondary, color: theme.text }]}
        />
        <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 4 }}>
          {unit}
        </ThemedText>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ThemedText type="body">Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollViewCompat
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl + (hasChanges ? 80 : 0),
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <View style={styles.profileSection}>
          <View style={[styles.avatarLarge, { backgroundColor: selectedAvatar.color + "20" }]}>
            <Feather name={selectedAvatar.icon} size={32} color={selectedAvatar.color} />
          </View>
          <TextInput
            value={settings.displayName}
            onChangeText={(text) => updateSetting("displayName", text)}
            placeholder="Your Name"
            placeholderTextColor={theme.placeholder}
            style={[styles.nameInput, { color: theme.text, borderBottomColor: theme.border }]}
          />
        </View>

        {renderSection("AVATAR", (
          <View style={styles.avatarGrid}>
            {AVATARS.map((avatar) => (
              <Pressable
                key={avatar.id}
                onPress={() => {
                  updateSetting("avatar", avatar.id);
                  if (Platform.OS !== "web") {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                }}
                style={[
                  styles.avatarOption,
                  { backgroundColor: avatar.color + "20" },
                  settings.avatar === avatar.id && { borderColor: avatar.color, borderWidth: 2 },
                ]}
              >
                <Feather name={avatar.icon} size={24} color={avatar.color} />
              </Pressable>
            ))}
          </View>
        ))}

        {renderSection("NOTIFICATIONS", (
          <>
            {renderToggleRow(
              "Enable Notifications",
              "Receive app notifications",
              settings.notificationsEnabled,
              (val) => updateSetting("notificationsEnabled", val),
              "bell"
            )}
            {renderToggleRow(
              "Hydration Reminders",
              "Get reminded to drink water",
              settings.hydrationReminders,
              (val) => updateSetting("hydrationReminders", val),
              "droplet"
            )}
            {renderToggleRow(
              "Pomodoro Alerts",
              "Timer completion notifications",
              settings.pomodoroNotifications,
              (val) => updateSetting("pomodoroNotifications", val),
              "clock"
            )}
          </>
        ))}

        {renderSection("DAILY GOALS", (
          <>
            {renderNumberInput(
              "Steps Goal",
              "steps",
              settings.dailyStepsGoal,
              (text) => updateSetting("dailyStepsGoal", parseInt(text, 10) || 0),
              "activity"
            )}
            {renderNumberInput(
              "Water Goal",
              "ml",
              settings.dailyWaterGoal,
              (text) => updateSetting("dailyWaterGoal", parseInt(text, 10) || 0),
              "droplet"
            )}
            {renderNumberInput(
              "Focus Goal",
              "min",
              settings.dailyFocusGoal,
              (text) => updateSetting("dailyFocusGoal", parseInt(text, 10) || 0),
              "target"
            )}
          </>
        ))}

        {renderSection("POMODORO SETTINGS", (
          <>
            {renderNumberInput(
              "Work Duration",
              "min",
              settings.pomodoroDuration,
              (text) => updateSetting("pomodoroDuration", parseInt(text, 10) || 25),
              "play"
            )}
            {renderNumberInput(
              "Short Break",
              "min",
              settings.shortBreakDuration,
              (text) => updateSetting("shortBreakDuration", parseInt(text, 10) || 5),
              "coffee"
            )}
            {renderNumberInput(
              "Long Break",
              "min",
              settings.longBreakDuration,
              (text) => updateSetting("longBreakDuration", parseInt(text, 10) || 15),
              "sunset"
            )}
          </>
        ))}

        {renderSection("DATA", (
          <Pressable
            onPress={handleResetData}
            style={[styles.dangerButton, { borderBottomColor: theme.border }]}
          >
            <View style={[styles.settingIcon, { backgroundColor: ChakraColors.error + "15" }]}>
              <Feather name="trash-2" size={18} color={ChakraColors.error} />
            </View>
            <View style={styles.settingContent}>
              <ThemedText type="body" style={{ color: ChakraColors.error }}>
                Reset All Data
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Delete all tasks, habits, and settings
              </ThemedText>
            </View>
          </Pressable>
        ))}

        <View style={styles.appInfo}>
          <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: "center" }}>
            Chakra v1.0.0
          </ThemedText>
          <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: "center", marginTop: 4 }}>
            Built with Expo
          </ThemedText>
        </View>
      </KeyboardAwareScrollViewCompat>

      {hasChanges ? (
        <View
          style={[
            styles.footer,
            { backgroundColor: theme.backgroundRoot, paddingBottom: insets.bottom + Spacing.lg },
          ]}
        >
          <Pressable
            onPress={handleSave}
            style={[styles.saveButton, { backgroundColor: ChakraColors.primary }]}
          >
            <Feather name="check" size={20} color="#FFFFFF" />
            <ThemedText type="body" style={{ color: "#FFFFFF", marginLeft: Spacing.sm, fontWeight: "600" }}>
              Save Changes
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  profileSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  nameInput: {
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    minWidth: 150,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
  },
  sectionCard: {
    padding: 0,
    overflow: "hidden",
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  avatarOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  numberInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  numberInput: {
    width: 64,
    height: 36,
    borderRadius: BorderRadius.sm,
    textAlign: "center",
    fontSize: 16,
  },
  dangerButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 0,
  },
  appInfo: {
    paddingVertical: Spacing["2xl"],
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
