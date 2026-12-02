import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import { useApp } from "../../lib/AppContext";
import { COLORS } from "../../lib/theme";

export default function ProfileTab() {
  const { signOut } = useAuth();
  const { user, setUser } = useApp();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        onPress: async () => {
          await signOut();
          setUser(null);
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account Permanently?",
      "This will permanently erase your profile, transactions, budgets, and income goals. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Forever",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              const res = await api.delete("/api/account", {
                data: { confirmation: "DELETE" },
              });
              if (res.data?.success) {
                await signOut();
                setUser(null);
                router.replace("/(auth)/login");
              }
            } catch {
              Alert.alert("Error", "Could not delete account.");
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const initials = (user?.fullName || "K")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>My Profile</Text>

        {/* Identity Card */}
        <View style={styles.card}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{user?.fullName || "Kashly User"}</Text>
              <Text style={styles.email}>{user?.email || "—"}</Text>
              <View style={styles.tagsRow}>
                <View style={styles.tagPrimary}>
                  <Text style={styles.tagPrimaryText}>VERIFIED</Text>
                </View>
                <View style={styles.tagSecondary}>
                  <Text style={styles.tagSecondaryText}>
                    {(user?.role || "USER").toUpperCase()}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.row2}>
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.statLabel}>CREDITS LEFT</Text>
            <Text style={[styles.statVal, { color: COLORS.secondary }]}>
              {user?.credits ?? 0}
            </Text>
          </View>
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.statLabel}>TRANSACTIONS</Text>
            <Text
              style={[
                styles.statVal,
                {
                  color: user?.isTransactionAllowed
                    ? COLORS.primary
                    : COLORS.danger,
                },
              ]}
            >
              {user?.isTransactionAllowed ? "ACTIVE" : "LOCKED"}
            </Text>
          </View>
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          onPress={handleSignOut}
          style={styles.signOutBtn}
          activeOpacity={0.85}
        >
          <Ionicons name="log-out-outline" size={18} color={COLORS.text} />
          <Text style={styles.signOutText}>SIGN OUT</Text>
        </TouchableOpacity>

        {/* Danger Zone */}
        <View style={styles.dangerCard}>
          <Text style={styles.dangerTitle}>DANGER ZONE</Text>
          <Text style={styles.dangerDesc}>
            Permanently delete your Kashly account and all financial data.
          </Text>
          <TouchableOpacity
            onPress={handleDeleteAccount}
            disabled={deleting}
            style={styles.deleteBtn}
            activeOpacity={0.85}
          >
            {deleting ? (
              <ActivityIndicator color={COLORS.danger} />
            ) : (
              <>
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                <Text style={styles.deleteText}>DELETE ACCOUNT</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: "900", marginBottom: 4 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    shadowColor: COLORS.black,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    backgroundColor: "rgba(16, 185, 129, 0.14)",
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: COLORS.primary, fontSize: 20, fontWeight: "900" },
  name: { color: COLORS.text, fontSize: 18, fontWeight: "900" },
  email: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  tagsRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  tagPrimary: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagPrimaryText: { color: COLORS.primary, fontSize: 9, fontWeight: "800" },
  tagSecondary: {
    backgroundColor: COLORS.cardInner,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagSecondaryText: { color: COLORS.textMuted, fontSize: 9, fontWeight: "800" },
  row2: { flexDirection: "row", gap: 12 },
  halfCard: { flex: 1 },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 4,
  },
  statVal: { fontSize: 20, fontWeight: "900" },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
  },
  signOutText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  dangerCard: {
    backgroundColor: "rgba(244, 63, 94, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.25)",
    padding: 16,
    gap: 10,
  },
  dangerTitle: {
    color: "#FDA4AF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  dangerDesc: { color: COLORS.textMuted, fontSize: 12, lineHeight: 18 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(244, 63, 94, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.4)",
    paddingVertical: 12,
  },
  deleteText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
});
