import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import { useApp } from "../../lib/AppContext";
import { COLORS, EXPENSE_CATEGORIES, formatBDT } from "../../lib/theme";

interface Budget {
  _id: string;
  category: string;
  limit: number;
  spent: number;
  month: number;
  year: number;
  note?: string;
}

interface IncomeGoal {
  _id: string;
  goalAmount: number;
  earned: number;
  month: number;
  year: number;
  note?: string;
}

const MONTH_NAMES = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function BudgetsAndGoalsTab() {
  const { refreshKey, triggerRefresh } = useApp();
  const [section, setSection] = useState<"budgets" | "goals">("budgets");

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<IncomeGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Budget modal state
  const [budgetModal, setBudgetModal] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState("");
  const [budgetNote, setBudgetNote] = useState("");

  // Goal modal state
  const [goalModal, setGoalModal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalAmount, setGoalAmount] = useState("");
  const [goalMonth, setGoalMonth] = useState(new Date().getMonth() + 1);
  const [goalYear, setGoalYear] = useState(new Date().getFullYear());
  const [goalNote, setGoalNote] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [bRes, gRes] = await Promise.all([
        api.get("/api/budgets"),
        api.get("/api/income-goals/history/all?page=1&limit=30"),
      ]);
      if (bRes.data?.success && Array.isArray(bRes.data.data)) {
        setBudgets(bRes.data.data);
      }
      if (gRes.data?.success && Array.isArray(gRes.data.data)) {
        setGoals(gRes.data.data);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const openNewBudget = () => {
    setEditingBudgetId(null);
    setCategory(EXPENSE_CATEGORIES[0]);
    setLimit("");
    setBudgetNote("");
    setBudgetModal(true);
  };

  const openEditBudget = (b: Budget) => {
    setEditingBudgetId(b._id);
    setCategory(b.category);
    setLimit(String(b.limit));
    setBudgetNote(b.note || "");
    setBudgetModal(true);
  };

  const handleSaveBudget = async () => {
    const limitNum = Number(limit);
    if (!Number.isFinite(limitNum) || limitNum <= 0) {
      Alert.alert("Invalid Limit", "Please enter a valid positive budget limit.");
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      const payload = {
        category,
        limit: limitNum,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        note: budgetNote.trim(),
      };

      const res = editingBudgetId
        ? await api.put(`/api/budgets/${editingBudgetId}`, payload)
        : await api.post("/api/budgets", payload);

      if (res.data?.success) {
        setBudgetModal(false);
        triggerRefresh();
        loadData();
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save budget";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBudget = (id: string) => {
    Alert.alert("Delete Budget?", "This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/api/budgets/${id}`);
            triggerRefresh();
            loadData();
          } catch {
            Alert.alert("Error", "Could not delete budget.");
          }
        },
      },
    ]);
  };

  const openNewGoal = () => {
    const now = new Date();
    setEditingGoalId(null);
    setGoalAmount("");
    setGoalMonth(now.getMonth() + 1);
    setGoalYear(now.getFullYear());
    setGoalNote("");
    setGoalModal(true);
  };

  const openEditGoal = (g: IncomeGoal) => {
    setEditingGoalId(g._id);
    setGoalAmount(String(g.goalAmount));
    setGoalMonth(g.month);
    setGoalYear(g.year);
    setGoalNote(g.note || "");
    setGoalModal(true);
  };

  const handleSaveGoal = async () => {
    const amountNum = Number(goalAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid income goal amount.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        goalAmount: amountNum,
        month: goalMonth,
        year: goalYear,
        note: goalNote.trim(),
      };

      const res = editingGoalId
        ? await api.put(`/api/income-goals/${editingGoalId}`, payload)
        : await api.post("/api/income-goals", payload);

      if (res.data?.success) {
        setGoalModal(false);
        triggerRefresh();
        loadData();
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save income goal";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGoal = (id: string) => {
    Alert.alert("Delete Income Goal?", "This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/api/income-goals/${id}`);
            triggerRefresh();
            loadData();
          } catch {
            Alert.alert("Error", "Could not delete income goal.");
          }
        },
      },
    ]);
  };

  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalLeft = totalLimit - totalSpent;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>
              {section === "budgets" ? "Monthly Budgets" : "Income Goals"}
            </Text>
            <Text style={styles.subtitle}>
              {section === "budgets"
                ? "Stay aligned with spending limits"
                : "Set and track monthly earning targets"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={section === "budgets" ? openNewBudget : openNewGoal}
            style={styles.newBtn}
          >
            <Ionicons name="add" size={16} color={COLORS.black} />
            <Text style={styles.newBtnText}>NEW</Text>
          </TouchableOpacity>
        </View>

        {/* Segmented Switcher */}
        <View style={styles.switcherRow}>
          <TouchableOpacity
            onPress={() => setSection("budgets")}
            style={[
              styles.switchTab,
              section === "budgets" && styles.switchTabActive,
            ]}
          >
            <Text
              style={[
                styles.switchText,
                section === "budgets" && styles.switchTextActive,
              ]}
            >
              BUDGETS ({budgets.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSection("goals")}
            style={[
              styles.switchTab,
              section === "goals" && styles.switchTabActive,
            ]}
          >
            <Text
              style={[
                styles.switchText,
                section === "goals" && styles.switchTextActive,
              ]}
            >
              INCOME GOALS ({goals.length})
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : section === "budgets" ? (
          <FlatList
            data={budgets}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  loadData();
                }}
                tintColor={COLORS.primary}
              />
            }
            ListHeaderComponent={
              budgets.length > 0 ? (
                <View style={styles.summaryCard}>
                  <View style={styles.sumCol}>
                    <Text style={styles.sumLabel}>BUDGETED</Text>
                    <Text style={styles.sumVal}>{formatBDT(totalLimit)}</Text>
                  </View>
                  <View style={styles.sumCol}>
                    <Text style={styles.sumLabel}>SPENT</Text>
                    <Text style={[styles.sumVal, { color: COLORS.danger }]}>
                      {formatBDT(totalSpent)}
                    </Text>
                  </View>
                  <View style={styles.sumCol}>
                    <Text style={styles.sumLabel}>
                      {totalLeft >= 0 ? "LEFT" : "OVER"}
                    </Text>
                    <Text
                      style={[
                        styles.sumVal,
                        {
                          color:
                            totalLeft >= 0 ? COLORS.primary : COLORS.danger,
                        },
                      ]}
                    >
                      {formatBDT(Math.abs(totalLeft))}
                    </Text>
                  </View>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No budgets for this month</Text>
                <Text style={styles.emptyDesc}>
                  Tap &quot;+ NEW&quot; to set your first spending limit.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const pct = Math.min((item.spent / item.limit) * 100, 100);
              const isOver = item.spent > item.limit;
              const barColor =
                pct < 50
                  ? COLORS.primary
                  : pct < 80
                    ? COLORS.warning
                    : COLORS.danger;

              return (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.catTitle}>{item.category}</Text>
                    <View style={styles.iconActions}>
                      <TouchableOpacity
                        onPress={() => openEditBudget(item)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="create-outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteBudget(item._id)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={COLORS.danger}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.amountBox}>
                    <View>
                      <Text style={styles.amtLabel}>SPENT</Text>
                      <Text style={styles.amtVal}>{formatBDT(item.spent)}</Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.amtLabel}>LIMIT</Text>
                      <Text style={styles.amtVal}>{formatBDT(item.limit)}</Text>
                    </View>
                  </View>

                  {!!item.note && (
                    <Text style={styles.noteBox}>&quot;{item.note}&quot;</Text>
                  )}

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${pct}%`, backgroundColor: barColor },
                      ]}
                    />
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={[styles.footerPct, { color: barColor }]}>
                      {pct.toFixed(0)}% Used
                    </Text>
                    <Text
                      style={[
                        styles.footerLeft,
                        { color: isOver ? COLORS.danger : COLORS.textMuted },
                      ]}
                    >
                      {isOver
                        ? `Exceeded by ${formatBDT(item.spent - item.limit)}`
                        : `${formatBDT(item.limit - item.spent)} left`}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        ) : (
          <FlatList
            data={goals}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  loadData();
                }}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No income goals yet</Text>
                <Text style={styles.emptyDesc}>
                  Tap &quot;+ NEW&quot; to set your monthly income target.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const pct = Math.min((item.earned / item.goalAmount) * 100, 100);
              const isAchieved = item.earned >= item.goalAmount;
              const barColor = isAchieved
                ? COLORS.primary
                : pct >= 50
                  ? COLORS.warning
                  : COLORS.danger;

              return (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.catTitle}>
                        {MONTH_NAMES[item.month]} {item.year}
                      </Text>
                      <Text style={styles.goalSub}>Monthly Income Target</Text>
                    </View>
                    <View style={styles.iconActions}>
                      <TouchableOpacity
                        onPress={() => openEditGoal(item)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="create-outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteGoal(item._id)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={COLORS.danger}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.amountBox}>
                    <View>
                      <Text style={styles.amtLabel}>EARNED</Text>
                      <Text style={[styles.amtVal, { color: COLORS.primary }]}>
                        {formatBDT(item.earned)}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.amtLabel}>GOAL</Text>
                      <Text style={styles.amtVal}>
                        {formatBDT(item.goalAmount)}
                      </Text>
                    </View>
                  </View>

                  {!!item.note && (
                    <Text style={styles.noteBox}>&quot;{item.note}&quot;</Text>
                  )}

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${pct}%`, backgroundColor: barColor },
                      ]}
                    />
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={[styles.footerPct, { color: barColor }]}>
                      {isAchieved
                        ? "Goal Achieved!"
                        : `${pct.toFixed(0)}% Complete`}
                    </Text>
                    <Text style={[styles.footerLeft, { color: COLORS.textMuted }]}>
                      {isAchieved
                        ? `+${formatBDT(item.earned - item.goalAmount)} extra`
                        : `${formatBDT(item.goalAmount - item.earned)} to go`}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Create / Edit Budget Modal */}
        <Modal
          visible={budgetModal}
          animationType="slide"
          transparent
          onRequestClose={() => setBudgetModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingBudgetId ? "EDIT BUDGET" : "NEW MONTHLY BUDGET"}
                </Text>
                <TouchableOpacity onPress={() => setBudgetModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.label}>CATEGORY</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 14 }}
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <TouchableOpacity
                      key={c}
                      onPress={() => setCategory(c)}
                      style={[
                        styles.chip,
                        category === c && styles.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          category === c && styles.chipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.label}>MONTHLY LIMIT (BDT)</Text>
                <TextInput
                  value={limit}
                  onChangeText={setLimit}
                  keyboardType="decimal-pad"
                  placeholder="5000"
                  placeholderTextColor={COLORS.textDim}
                  style={styles.input}
                />

                <Text style={styles.label}>NOTE (OPTIONAL)</Text>
                <TextInput
                  value={budgetNote}
                  onChangeText={setBudgetNote}
                  placeholder="Budget note..."
                  placeholderTextColor={COLORS.textDim}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={handleSaveBudget}
                  disabled={submitting}
                  style={styles.saveBtn}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.black} />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {editingBudgetId ? "UPDATE BUDGET" : "CREATE BUDGET"}
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Create / Edit Income Goal Modal */}
        <Modal
          visible={goalModal}
          animationType="slide"
          transparent
          onRequestClose={() => setGoalModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingGoalId ? "EDIT INCOME GOAL" : "SET INCOME GOAL"}
                </Text>
                <TouchableOpacity onPress={() => setGoalModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.label}>TARGET AMOUNT (BDT)</Text>
                <TextInput
                  value={goalAmount}
                  onChangeText={setGoalAmount}
                  keyboardType="decimal-pad"
                  placeholder="50000"
                  placeholderTextColor={COLORS.textDim}
                  style={styles.input}
                  autoFocus
                />

                <Text style={styles.label}>MONTH</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 14 }}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setGoalMonth(m)}
                      style={[
                        styles.chip,
                        goalMonth === m && styles.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          goalMonth === m && styles.chipTextActive,
                        ]}
                      >
                        {MONTH_NAMES[m].slice(0, 3)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.label}>YEAR</Text>
                <View style={styles.yearRow}>
                  {[
                    new Date().getFullYear(),
                    new Date().getFullYear() + 1,
                  ].map((y) => (
                    <TouchableOpacity
                      key={y}
                      onPress={() => setGoalYear(y)}
                      style={[
                        styles.chip,
                        goalYear === y && styles.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          goalYear === y && styles.chipTextActive,
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>NOTE (OPTIONAL)</Text>
                <TextInput
                  value={goalNote}
                  onChangeText={setGoalNote}
                  placeholder="e.g. Salary + Freelance target"
                  placeholderTextColor={COLORS.textDim}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={handleSaveGoal}
                  disabled={submitting}
                  style={styles.saveBtn}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.black} />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {editingGoalId ? "UPDATE GOAL" : "SAVE INCOME GOAL"}
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: "900" },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  newBtnText: {
    color: COLORS.black,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  switcherRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  switchTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  switchText: { color: COLORS.textMuted, fontSize: 11, fontWeight: "800" },
  switchTextActive: { color: COLORS.black },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { padding: 16, gap: 12 },
  summaryCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: COLORS.cardElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  sumCol: { flex: 1 },
  sumLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 4,
  },
  sumVal: { color: COLORS.text, fontSize: 15, fontWeight: "900" },
  emptyBox: {
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardSubtle,
  },
  emptyTitle: { color: COLORS.text, fontSize: 15, fontWeight: "700" },
  emptyDesc: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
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
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderBottomColor: COLORS.border,
  },
  catTitle: { color: COLORS.text, fontSize: 16, fontWeight: "800" },
  goalSub: { color: COLORS.textDim, fontSize: 11, marginTop: 1 },
  iconActions: { flexDirection: "row", gap: 6 },
  iconBtn: {
    padding: 6,
    backgroundColor: COLORS.cardInner,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amountBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: COLORS.cardInner,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 10,
  },
  amtLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 2,
  },
  amtVal: { color: COLORS.text, fontSize: 16, fontWeight: "900" },
  noteBox: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontStyle: "italic",
    backgroundColor: COLORS.cardInner,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    padding: 8,
    marginBottom: 10,
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  progressFill: { height: "100%" },
  cardFooter: { flexDirection: "row", justifyContent: "space-between" },
  footerPct: { fontSize: 12, fontWeight: "800" },
  footerLeft: { fontSize: 12, fontWeight: "600" },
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
    maxHeight: "88%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textMuted, fontSize: 12, fontWeight: "600" },
  chipTextActive: { color: COLORS.black, fontWeight: "800" },
  yearRow: { flexDirection: "row", marginBottom: 14 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  saveBtnText: {
    color: COLORS.black,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
});
