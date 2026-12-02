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

export default function BudgetsTab() {
  const { refreshKey, triggerRefresh } = useApp();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadBudgets = useCallback(async () => {
    try {
      const res = await api.get("/api/budgets");
      if (res.data?.success && Array.isArray(res.data.data)) {
        setBudgets(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets, refreshKey]);

  const handleCreate = async () => {
    const limitNum = Number(limit);
    if (!Number.isFinite(limitNum) || limitNum <= 0) {
      Alert.alert("Invalid Limit", "Please enter a valid positive budget limit.");
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      const res = await api.post("/api/budgets", {
        category,
        limit: limitNum,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        note: note.trim(),
      });

      if (res.data?.success) {
        setModalVisible(false);
        setLimit("");
        setNote("");
        triggerRefresh();
        loadBudgets();
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to create budget";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Budget?", "This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/api/budgets/${id}`);
            triggerRefresh();
            loadBudgets();
          } catch {
            Alert.alert("Error", "Could not delete budget.");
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
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Monthly Budgets</Text>
            <Text style={styles.subtitle}>Stay aligned with spending limits</Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={styles.newBtn}
          >
            <Ionicons name="add" size={16} color={COLORS.black} />
            <Text style={styles.newBtnText}>NEW</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={budgets}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  loadBudgets();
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
                    <TouchableOpacity onPress={() => handleDelete(item._id)}>
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color={COLORS.textMuted}
                      />
                    </TouchableOpacity>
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
        )}

        {/* Create Budget Modal */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>NEW MONTHLY BUDGET</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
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
                  value={note}
                  onChangeText={setNote}
                  placeholder="Budget note..."
                  placeholderTextColor={COLORS.textDim}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={handleCreate}
                  disabled={submitting}
                  style={styles.saveBtn}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.black} />
                  ) : (
                    <Text style={styles.saveBtnText}>CREATE BUDGET</Text>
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
  amountBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: COLORS.cardInner,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 12,
  },
  amtLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 2,
  },
  amtVal: { color: COLORS.text, fontSize: 16, fontWeight: "900" },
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
    maxHeight: "85%",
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
