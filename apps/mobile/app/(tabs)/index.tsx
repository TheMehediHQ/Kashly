import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import { useApp } from "../../lib/AppContext";
import { COLORS, formatBDT } from "../../lib/theme";

interface TransactionItem {
  _id: string;
  amount: number;
  category: string;
  method: string;
  date: string;
  transactionType: "income" | "expense";
}

interface CategoryStat {
  category: string;
  amount: number;
  percentage: number;
}

export default function DashboardTab() {
  const router = useRouter();
  const { user, refreshKey, triggerRefresh, fetchMe } = useApp();

  const [balance, setBalance] = useState(0);
  const [income, setIncome] = useState(0);
  const [expense, setExpense] = useState(0);
  const [savingsRate, setSavingsRate] = useState(0);
  const [topCategories, setTopCategories] = useState<CategoryStat[]>([]);
  const [recentTxns, setRecentTxns] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [balRes, sumRes, txRes, anaRes] = await Promise.all([
        api.get("/api/balance"),
        api.get("/api/summary"),
        api.get("/api/transactions?limit=5"),
        api.get("/api/analytics?months=3"),
      ]);

      if (typeof balRes.data?.balance === "number") {
        setBalance(balRes.data.balance);
      }
      if (sumRes.data?.data) {
        setIncome(sumRes.data.data.thisMonthIncome || 0);
        setExpense(sumRes.data.data.thisMonthExpense || 0);
      }
      if (Array.isArray(txRes.data?.data)) {
        setRecentTxns(txRes.data.data);
      }
      if (anaRes.data?.data) {
        setSavingsRate(anaRes.data.data.totals?.savingsRate || 0);
        setTopCategories(
          (anaRes.data.data.categoryBreakdown || []).slice(0, 4)
        );
      }
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshKey]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadDashboard(), fetchMe()]);
    triggerRefresh();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeText}>DASHBOARD</Text>
            </View>
            <Text style={styles.greeting}>
              Hello,{" "}
              <Text style={{ color: COLORS.primary }}>
                {user?.fullName?.split(" ")[0] || "User"}
              </Text>
            </Text>
          </View>
          <View style={styles.creditsPill}>
            <Ionicons name="flash" size={13} color={COLORS.secondary} />
            <Text style={styles.creditsText}>{user?.credits ?? 0} Credits</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.centerLoader}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <>
            {/* Net Balance Card */}
            <View style={[styles.card, styles.balanceCard]}>
              <Text style={styles.cardLabel}>TOTAL NET BALANCE</Text>
              <Text style={styles.balanceValue}>{formatBDT(balance)}</Text>
              <View style={styles.balanceFooter}>
                <Text style={styles.mutedSmall}>
                  Savings Rate:{" "}
                  <Text style={{ color: COLORS.primary, fontWeight: "700" }}>
                    {savingsRate}%
                  </Text>
                </Text>
                <TouchableOpacity onPress={() => router.push("/(tabs)/wallet")}>
                  <Text style={styles.linkText}>Open Wallet →</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Monthly Income & Expense Row */}
            <View style={styles.row2}>
              <View style={[styles.card, styles.halfCard]}>
                <Text style={styles.cardLabel}>MONTHLY INCOME</Text>
                <Text style={[styles.statValue, { color: COLORS.primary }]}>
                  {formatBDT(income)}
                </Text>
              </View>
              <View style={[styles.card, styles.halfCard]}>
                <Text style={styles.cardLabel}>MONTHLY EXPENSE</Text>
                <Text style={[styles.statValue, { color: COLORS.danger }]}>
                  {formatBDT(expense)}
                </Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.row2}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: COLORS.primary }]}
                onPress={() => router.push("/(tabs)/wallet")}
                activeOpacity={0.85}
              >
                <Ionicons name="add-circle-outline" size={18} color={COLORS.black} />
                <Text style={[styles.actionText, { color: COLORS.black }]}>
                  Add Entry
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: COLORS.card,
                    borderWidth: 1,
                    borderColor: COLORS.secondary,
                  },
                ]}
                onPress={() => router.push("/(tabs)/chat")}
                activeOpacity={0.85}
              >
                <Ionicons name="sparkles" size={16} color={COLORS.secondary} />
                <Text style={[styles.actionText, { color: COLORS.secondary }]}>
                  AI Quick Log
                </Text>
              </TouchableOpacity>
            </View>

            {/* Top Categories */}
            {topCategories.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>TOP SPENDING THIS MONTH</Text>
                {topCategories.map((cat) => (
                  <View key={cat.category} style={styles.catRow}>
                    <View style={styles.catHeader}>
                      <Text style={styles.catName}>{cat.category}</Text>
                      <Text style={styles.catAmt}>
                        {formatBDT(cat.amount)} ({cat.percentage}%)
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${Math.min(100, cat.percentage)}%` },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Recent Transactions */}
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>RECENT ACTIVITY</Text>
                <TouchableOpacity onPress={() => router.push("/(tabs)/wallet")}>
                  <Text style={styles.linkText}>View All</Text>
                </TouchableOpacity>
              </View>

              {recentTxns.length === 0 ? (
                <Text style={styles.emptyText}>
                  No transactions yet. Tap &quot;Add Entry&quot; or ask Kashly AI!
                </Text>
              ) : (
                recentTxns.map((tx) => {
                  const isInc = tx.transactionType === "income";
                  return (
                    <View key={tx._id} style={styles.txRow}>
                      <View style={styles.txLeft}>
                        <View
                          style={[
                            styles.txIcon,
                            {
                              backgroundColor: isInc
                                ? "rgba(16, 185, 129, 0.12)"
                                : "rgba(244, 63, 94, 0.12)",
                            },
                          ]}
                        >
                          <Ionicons
                            name={isInc ? "arrow-up" : "arrow-down"}
                            size={16}
                            color={isInc ? COLORS.primary : COLORS.danger}
                          />
                        </View>
                        <View>
                          <Text style={styles.txCat}>{tx.category}</Text>
                          <Text style={styles.txMeta}>
                            {tx.method} • {tx.date}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.txAmount,
                          { color: isInc ? COLORS.primary : COLORS.danger },
                        ]}
                      >
                        {isInc ? "+" : "-"}
                        {formatBDT(tx.amount)}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 4,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
    marginBottom: 8,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  badgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  greeting: { color: COLORS.text, fontSize: 24, fontWeight: "900" },
  creditsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  creditsText: { color: COLORS.secondary, fontSize: 11, fontWeight: "700" },
  centerLoader: { paddingVertical: 60, alignItems: "center" },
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
  balanceCard: {
    backgroundColor: COLORS.cardElevated,
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  cardLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  balanceValue: {
    color: COLORS.text,
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  balanceFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderTopColor: COLORS.border,
  },
  mutedSmall: { color: COLORS.textMuted, fontSize: 12 },
  linkText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
  row2: { flexDirection: "row", gap: 12 },
  halfCard: { flex: 1 },
  statValue: { fontSize: 20, fontWeight: "900", marginTop: 2 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
  },
  actionText: { fontSize: 13, fontWeight: "800", letterSpacing: 0.5 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  catRow: { marginBottom: 10 },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  catName: { color: COLORS.text, fontSize: 12, fontWeight: "600" },
  catAmt: { color: COLORS.textMuted, fontSize: 11 },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressFill: { height: "100%", backgroundColor: COLORS.primary },
  emptyText: { color: COLORS.textDim, fontSize: 13, paddingVertical: 12 },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  txLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  txIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  txCat: { color: COLORS.text, fontSize: 14, fontWeight: "700" },
  txMeta: { color: COLORS.textDim, fontSize: 11, marginTop: 1 },
  txAmount: { fontSize: 14, fontWeight: "800" },
});
