import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import WorkspaceScreen from "@/screens/WorkspaceScreen";
import CalendarScreen from "@/screens/CalendarScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type WorkspaceStackParamList = {
  Workspace: undefined;
  Calendar: undefined;
};

const Stack = createNativeStackNavigator<WorkspaceStackParamList>();

export default function WorkspaceStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Workspace"
        component={WorkspaceScreen}
        options={{
          headerTitle: () => <HeaderTitle title="Chakra" />,
        }}
      />
      <Stack.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          headerTitle: "Calendar",
        }}
      />
    </Stack.Navigator>
  );
}
