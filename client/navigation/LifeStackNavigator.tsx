import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LifeScreen from "@/screens/LifeScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type LifeStackParamList = {
  Life: undefined;
};

const Stack = createNativeStackNavigator<LifeStackParamList>();

export default function LifeStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Life"
        component={LifeScreen}
        options={{
          headerTitle: "Life",
        }}
      />
    </Stack.Navigator>
  );
}
