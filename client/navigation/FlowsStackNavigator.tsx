import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import FlowsScreen from "@/screens/FlowsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type FlowsStackParamList = {
  Flows: undefined;
};

const Stack = createNativeStackNavigator<FlowsStackParamList>();

export default function FlowsStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Flows"
        component={FlowsScreen}
        options={{
          headerTitle: "Flows",
        }}
      />
    </Stack.Navigator>
  );
}
