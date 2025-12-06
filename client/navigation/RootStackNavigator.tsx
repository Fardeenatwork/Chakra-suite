import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import TaskModal from "@/screens/modals/TaskModal";
import ClipboardModal from "@/screens/modals/ClipboardModal";
import TransactionModal from "@/screens/modals/TransactionModal";
import PomodoroModal from "@/screens/modals/PomodoroModal";
import FlowBuilderModal from "@/screens/modals/FlowBuilderModal";
import SettingsScreen from "@/screens/SettingsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  TaskModal: { taskId?: string } | undefined;
  ClipboardModal: undefined;
  TransactionModal: { transactionId?: string } | undefined;
  PomodoroModal: undefined;
  FlowBuilderModal: { flowId?: string } | undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const modalOptions = useScreenOptions({ transparent: false });

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TaskModal"
        component={TaskModal}
        options={{
          ...modalOptions,
          presentation: "modal",
          headerTitle: "Task",
        }}
      />
      <Stack.Screen
        name="ClipboardModal"
        component={ClipboardModal}
        options={{
          ...modalOptions,
          presentation: "modal",
          headerTitle: "Clipboard",
        }}
      />
      <Stack.Screen
        name="TransactionModal"
        component={TransactionModal}
        options={{
          ...modalOptions,
          presentation: "modal",
          headerTitle: "Transaction",
        }}
      />
      <Stack.Screen
        name="PomodoroModal"
        component={PomodoroModal}
        options={{
          ...modalOptions,
          presentation: "modal",
          headerTitle: "Pomodoro",
        }}
      />
      <Stack.Screen
        name="FlowBuilderModal"
        component={FlowBuilderModal}
        options={{
          ...modalOptions,
          presentation: "modal",
          headerTitle: "Flow Builder",
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerTitle: "Settings",
        }}
      />
    </Stack.Navigator>
  );
}
