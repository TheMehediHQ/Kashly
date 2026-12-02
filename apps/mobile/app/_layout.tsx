import React, { useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";
import { ClerkProvider, ClerkLoaded, useAuth } from "@clerk/clerk-expo";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { tokenCache } from "../lib/tokenCache";
import { AppProvider } from "../lib/AppContext";
import { COLORS } from "../lib/theme";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";

function AuthGate() {
  const { isSignedIn, isLoaded } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isLoaded, isSignedIn, segments, router]);

  if (!isLoaded) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loaderText}>KASHLY</Text>
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  if (!publishableKey) {
    return (
      <SafeAreaProvider>
        <View style={styles.loader}>
          <StatusBar style="light" />
          <Text style={styles.errorTitle}>Missing Clerk Key</Text>
          <Text style={styles.errorDesc}>
            Set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in apps/mobile/.env
          </Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <ClerkLoaded>
          <AppProvider>
            <StatusBar style="light" />
            <AuthGate />
          </AppProvider>
        </ClerkLoaded>
      </ClerkProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loaderText: {
    marginTop: 14,
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 3,
  },
  errorTitle: {
    color: COLORS.danger,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 8,
  },
  errorDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
});
