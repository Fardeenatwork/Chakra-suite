import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";

import WorkspaceStackNavigator from "@/navigation/WorkspaceStackNavigator";
import SearchStackNavigator from "@/navigation/SearchStackNavigator";
import WalletStackNavigator from "@/navigation/WalletStackNavigator";
import FlowsStackNavigator from "@/navigation/FlowsStackNavigator";
import LifeStackNavigator from "@/navigation/LifeStackNavigator";
import { useTheme } from "@/hooks/useTheme";
import { ChakraColors } from "@/constants/theme";

export type MainTabParamList = {
  WorkspaceTab: undefined;
  SearchTab: undefined;
  WalletTab: undefined;
  FlowsTab: undefined;
  LifeTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="WorkspaceTab"
      screenOptions={{
        tabBarActiveTintColor: ChakraColors.primary,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
          }),
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="WorkspaceTab"
        component={WorkspaceStackNavigator}
        options={{
          title: "Workspace",
          tabBarIcon: ({ color, size }) => (
            <Feather name="clipboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchStackNavigator}
        options={{
          title: "Search",
          tabBarIcon: ({ color, size }) => (
            <Feather name="search" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="WalletTab"
        component={WalletStackNavigator}
        options={{
          title: "Wallet",
          tabBarIcon: ({ color, size }) => (
            <Feather name="credit-card" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="FlowsTab"
        component={FlowsStackNavigator}
        options={{
          title: "Flows",
          tabBarIcon: ({ color, size }) => (
            <Feather name="zap" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="LifeTab"
        component={LifeStackNavigator}
        options={{
          title: "Life",
          tabBarIcon: ({ color, size }) => (
            <Feather name="activity" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
