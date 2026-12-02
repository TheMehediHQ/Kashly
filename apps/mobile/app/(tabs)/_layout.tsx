import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../lib/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.bg,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textDim,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 0.5,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="grid-outline"
              size={size - 2}
              color={focused ? COLORS.primary : COLORS.textDim}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: "Wallet",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="wallet-outline"
              size={size - 2}
              color={focused ? COLORS.primary : COLORS.textDim}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="budgets"
        options={{
          title: "Budgets",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="pie-chart-outline"
              size={size - 2}
              color={focused ? COLORS.primary : COLORS.textDim}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Kashly AI",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="sparkles-outline"
              size={size - 2}
              color={focused ? COLORS.primary : COLORS.textDim}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="person-outline"
              size={size - 2}
              color={focused ? COLORS.primary : COLORS.textDim}
            />
          ),
        }}
      />
    </Tabs>
  );
}
