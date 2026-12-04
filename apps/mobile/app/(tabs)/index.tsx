import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  FlatList,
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

interface MonthlyTrendItem {
  year: number;
  month: number;
  label: string;
  income: number;
  expense: number;
}

interface IncomeGoal {
  _id: string;
  goalAmount: number;
  earned: number;
  month: number;
  year: number;
}

interface NotificationItem {
  _id: string;
  type: "success" | "warning" | "critical" | "info";
  title: string;
  message: string;
  read: boolean;
}

export default function DashboardTab() {
  const router = useRouter();
  const { user, refreshKey, triggerRefresh, fetchMe } = useApp();

  const [balance, setBalance] = useState(0);
  const [income, setIncome] = useState(0);
  const [expense, setExpense] = useState(0);
  const [savingsRate, setSavingsRate] = useState(0);
  const [topCategories, setTopCategories] = useState<CategoryStat[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyTrendItem[]>([]);
  const [incomeGoal, setIncomeGoal] = useState<IncomeGoal | null>(null);
  const [recentTxns, setRecentTxns] = useState<TransactionItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifModal, setNotifModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashResult, anaResult, goalResult, notifResult] =
        await Promise.allSettled([
          api.get("/api/dashboard"),
          api.get("/api/analytics?months=6"),
          api.get("/api/income-goals"),
          api.get("/api/notifications"),
        ]);

      if (dashResult.status === "fulfilled" && dashResult.value.data?.data) {
        const dash = dashResult.value.data.data;
        if (typeof dash.balance === "number") {
          setBalance(dash.balance);
        }
        if (dash.summary) {
          setIncome(dash.summary.thisMonthIncome || 0);
          setExpense(dash.summary.thisMonthExpense || 0);
        }
        if (Array.isArray(dash.recentTransactions)) {
          setRecentTxns(dash.recentTransactions);
        }
      }
      if (anaResult.status === "fulfilled" && anaResult.value.data?.data) {
        const ana = anaResult.value.data.data;
        setSavingsRate(ana.totals?.savingsRate || 0);
        setTopCategories((ana.categoryBreakdown || []).slice(0, 4));
        setMonthlyTrend(ana.monthlyTrend || []);
      }
      if (goalResult.status === "fulfilled" && goalResult.value.data?.success) {
        setIncomeGoal(goalResult.value.data.data || null);
      }
      if (notifResult.status === "fulfilled" && notifResult.value.data?.success) {
        setNotifications(notifResult.value.data.notifications || []);
        setUnreadCount(notifResult.value.data.unreadCount || 0);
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

  const markAllRead = async () => {
    try {
      await api.patch("/api/notifications/read", {});
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await api.delete(`/api/notifications/${id}`);
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore
    }
  };

  const maxTrend = Math.max(
    1,
    ...monthlyTrend.flatMap((m) => [m.income, m.expense])
  );

  const goalPct = incomeGoal
    ? Math.min((incomeGoal.earned / incomeGoal.goalAmount) * 100, 100)
    : 0;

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

          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={() => setNotifModal(true)}
              style={styles.bellBtn}
            >
              <Ionicons
                name="notifications-outline"
                size={18}
                color={COLORS.text}
              />
              {unreadCount > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <View style={styles.creditsPill}>
              <Ionicons name="flash" size={13} color={COLORS.secondary} />
              <Text style={styles.creditsText}>
                {user?.credits ?? 0} Credits
              </Text>
            </View>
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

            {/* Current Month Income Goal Card */}
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>MONTHLY INCOME GOAL</Text>
                <TouchableOpacity onPress={() => router.push("/(tabs)/budgets")}>
                  <Text style={styles.linkText}>
                    {incomeGoal ? "Manage →" : "Set Goal →"}
                  </Text>
                </TouchableOpacity>
              </View>
              {incomeGoal ? (
                <>
                  <View style={styles.goalRow}>
                    <Text style={styles.goalVal}>
                      {formatBDT(incomeGoal.earned)}{" "}
                      <Text style={styles.goalOf}>
                        / {formatBDT(incomeGoal.goalAmount)}
                      </Text>
                    </Text>
                    <Text style={styles.goalPct}>{goalPct.toFixed(0)}%</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${goalPct}%` },
                      ]}
                    />
                  </View>
                </>
              ) : (
                <Text style={styles.mutedSmall}>
                  No income goal set for this month yet.
                </Text>
              )}
            </View>

            {/* Quick Actions */}
            <View style={styles.row2}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: COLORS.primary }]}
                onPress={() => router.push("/(tabs)/wallet")}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={18}
                  color={COLORS.black}
                />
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

            {/* 6-Month Cash Flow Chart */}
            {monthlyTrend.length > 0 && (
              <View style={styles.card}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>6-MONTH CASH FLOW</Text>
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendBox,
                          { backgroundColor: COLORS.primary },
                        ]}
                      />
                      <Text style={styles.legendTxt}>In</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendBox,
                          { backgroundColor: COLORS.danger },
                        ]}
                      />
                      <Text style={styles.legendTxt}>Out</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.chartArea}>
                  {monthlyTrend.map((m) => {
                    const inH = Math.max(
                      m.income > 0 ? 6 : 2,
                      Math.round((m.income / maxTrend) * 90)
                    );
                    const outH = Math.max(
                      m.expense > 0 ? 6 : 2,
                      Math.round((m.expense / maxTrend) * 90)
                    );
                    return (
                      <View
                        key={`${m.year}-${m.month}`}
                        style={styles.chartCol}
                      >
                        <View style={styles.barsPair}>
                          <View
                            style={[
                              styles.bar,
                              {
                                height: inH,
                                backgroundColor:
                                  m.income > 0
                                    ? COLORS.primary
                                    : COLORS.border,
                              },
                            ]}
                          />
                          <View
                            style={[
                              styles.bar,
                              {
                                height: outH,
                                backgroundColor:
                                  m.expense > 0
                                    ? COLORS.danger
                                    : COLORS.border,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.chartLabel}>{m.label}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Top Categories */}
            {topCategories.length > 0 && (
              <View style={styles.card}>
                <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>
                  TOP SPENDING THIS MONTH
                </Text>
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

        {/* Notifications Modal */}
        <Modal
          visible={notifModal}
          animationType="slide"
          transparent
          onRequestClose={() => setNotifModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>NOTIFICATIONS</Text>
                <View style={styles.modalHeaderRight}>
                  {unreadCount > 0 && (
                    <TouchableOpacity onPress={markAllRead}>
                      <Text style={styles.linkText}>Mark all read</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => setNotifModal(false)}>
                    <Ionicons name="close" size={22} color={COLORS.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>

              <FlatList
                data={notifications}
                keyExtractor={(item) => item._id}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No notifications yet.</Text>
                }
                renderItem={({ item }) => (
                  <View
                    style={[
                      styles.notifRow,
                      !item.read && { borderColor: COLORS.primary },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifTitle}>{item.title}</Text>
                      <Text style={styles.notifMsg}>{item.message}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => deleteNotification(item._id)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={COLORS.textDim}
                      />
                    </TouchableOpacity>
                  </View>
                )}
              />
            </View>
          </View>
        </Modal>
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
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  bellBtn: {
    padding: 7,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: "relative",
  },
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: COLORS.danger,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  bellBadgeText: { color: COLORS.text, fontSize: 9, fontWeight: "900" },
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
  goalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 8,
  },
  goalVal: { color: COLORS.primary, fontSize: 16, fontWeight: "900" },
  goalOf: { color: COLORS.textMuted, fontSize: 12, fontWeight: "600" },
  goalPct: { color: COLORS.primary, fontSize: 12, fontWeight: "800" },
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
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  legendRow: { flexDirection: "row", gap: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendBox: { width: 8, height: 8 },
  legendTxt: { color: COLORS.textMuted, fontSize: 10, fontWeight: "700" },
  chartArea: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 116,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chartCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  barsPair: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    marginBottom: 6,
  },
  bar: { width: 10 },
  chartLabel: {
    color: COLORS.textDim,
    fontSize: 10,
    fontWeight: "700",
    paddingBottom: 4,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    maxHeight: "75%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalHeaderRight: { flexDirection: "row", alignItems: "center", gap: 14 },
  modalTitle: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  notifRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 8,
  },
  notifTitle: { color: COLORS.text, fontSize: 13, fontWeight: "700" },
  notifMsg: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
});
