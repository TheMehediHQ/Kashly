import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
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
import {
  COLORS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatBDT,
} from "../../lib/theme";

interface Transaction {
  _id: string;
  amount: number;
  category: string;
  method: string;
  date: string;
  time?: string;
  note?: string;
  transactionType: "income" | "expense";
}

export default function WalletTab() {
  const { user, setUser, refreshKey, triggerRefresh } = useApp();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">(
    "all"
  );
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit Transaction Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txType, setTxType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [method, setMethod] = useState("Cash");
  const [txDate, setTxDate] = useState("");
  const [txTime, setTxTime] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadTransactions = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        type: filterType,
        limit: "50",
      });
      if (search.trim()) params.append("search", search.trim());
      if (methodFilter !== "all") params.append("method", methodFilter);

      const res = await api.get(`/api/transactions?${params.toString()}`);
      if (Array.isArray(res.data?.data)) {
        setTransactions(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterType, methodFilter, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadTransactions();
    }, 250);
    return () => clearTimeout(t);
  }, [loadTransactions, refreshKey]);

  const openNewModal = (type: "income" | "expense") => {
    if ((user?.credits ?? 0) < 1) {
      Alert.alert(
        "No Credits Left",
        "You have 0 credits remaining. Contact admin to add credits."
      );
      return;
    }
    const now = new Date();
    setEditingTxId(null);
    setTxType(type);
    setCategory(
      type === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
    setMethod("Cash");
    setTxDate(now.toISOString().split("T")[0]);
    setTxTime(
      now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    );
    setAmount("");
    setNote("");
    setModalVisible(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTxId(tx._id);
    setTxType(tx.transactionType);
    setAmount(String(tx.amount));
    setCategory(tx.category);
    setMethod(tx.method || "Cash");
    setTxDate(tx.date);
    setTxTime(tx.time || "12:00 PM");
    setNote(tx.note || "");
    setModalVisible(true);
  };

  const handleSave = async () => {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      Alert.alert("Invalid Amount", "Please enter an amount greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingTxId) {
        const res = await api.put(`/api/transactions/${editingTxId}`, {
          amount: num,
          category,
          method,
          date: txDate,
          time: txTime,
          note: note.trim(),
        });

        if (res.data?.success) {
          setModalVisible(false);
          triggerRefresh();
          loadTransactions();
        }
      } else {
        const res = await api.post("/api/transactions", {
          amount: num,
          category,
          method,
          date: txDate,
          time: txTime,
          note: note.trim(),
          transactionType: txType,
        });

        if (res.data?.success) {
          if (user) {
            setUser({
              ...user,
              credits:
                typeof res.data.remainingCredits === "number"
                  ? res.data.remainingCredits
                  : Math.max(0, (user.credits ?? 1) - 1),
            });
          }
          setModalVisible(false);
          triggerRefresh();
          loadTransactions();
        }
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save transaction";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Transaction?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/api/transactions/${id}`);
            triggerRefresh();
            loadTransactions();
          } catch {
            Alert.alert("Error", "Could not delete transaction.");
          }
        },
      },
    ]);
  };

  const categoriesList =
    txType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Wallet &amp; Cash Flow</Text>
          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => openNewModal("income")}
              style={[styles.addBtn, { backgroundColor: COLORS.primary }]}
            >
              <Ionicons name="add" size={16} color={COLORS.black} />
              <Text style={[styles.addBtnText, { color: COLORS.black }]}>
                INCOME
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openNewModal("expense")}
              style={[styles.addBtn, { backgroundColor: COLORS.danger }]}
            >
              <Ionicons name="remove" size={16} color={COLORS.text} />
              <Text style={[styles.addBtnText, { color: COLORS.text }]}>
                EXPENSE
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search, Type & Method Filters */}
        <View style={styles.filterBox}>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={16} color={COLORS.textDim} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search note, category, method, amount..."
              placeholderTextColor={COLORS.textDim}
              style={styles.searchInput}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={16} color={COLORS.textDim} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.tabsRow}>
            {(["all", "income", "expense"] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setFilterType(t)}
                style={[
                  styles.filterTab,
                  filterType === t && styles.filterTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    filterType === t && styles.filterTabTextActive,
                  ]}
                >
                  {t.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {["all", ...PAYMENT_METHODS].map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMethodFilter(m)}
                style={[
                  styles.methodChip,
                  methodFilter === m && styles.methodChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.methodChipText,
                    methodFilter === m && styles.methodChipTextActive,
                  ]}
                >
                  {m === "all" ? "All Methods" : m}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* List */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={transactions}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  loadTransactions();
                }}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No transactions found.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const isInc = item.transactionType === "income";
              return (
                <View style={styles.txCard}>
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
                    <View style={{ flex: 1 }}>
                      <Text style={styles.txCat}>{item.category}</Text>
                      <Text style={styles.txMeta}>
                        {item.method} • {item.date}
                        {item.time ? ` • ${item.time}` : ""}
                      </Text>
                      {!!item.note && (
                        <Text style={styles.txNote} numberOfLines={1}>
                          &quot;{item.note}&quot;
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.txRight}>
                    <Text
                      style={[
                        styles.txAmt,
                        { color: isInc ? COLORS.primary : COLORS.danger },
                      ]}
                    >
                      {isInc ? "+" : "-"}
                      {formatBDT(item.amount)}
                    </Text>
                    <View style={styles.txActions}>
                      <TouchableOpacity
                        onPress={() => openEditModal(item)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="create-outline"
                          size={14}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDelete(item._id)}
                        style={styles.iconBtn}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={14}
                          color={COLORS.danger}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Add / Edit Transaction Modal */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingTxId ? "EDIT" : "NEW"} {txType.toUpperCase()}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.label}>AMOUNT (BDT)</Text>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={COLORS.textDim}
                  style={styles.amountInput}
                  autoFocus={!editingTxId}
                />

                {!editingTxId && (
                  <View style={styles.quickRow}>
                    {[50, 100, 500, 1000].map((v) => (
                      <TouchableOpacity
                        key={v}
                        onPress={() =>
                          setAmount(String((Number(amount) || 0) + v))
                        }
                        style={styles.quickChip}
                      >
                        <Text style={styles.quickChipText}>+৳{v}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={styles.label}>CATEGORY</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 14 }}
                >
                  {categoriesList.map((c) => (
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

                <Text style={styles.label}>PAYMENT METHOD</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 14 }}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setMethod(m)}
                      style={[styles.chip, method === m && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          method === m && styles.chipTextActive,
                        ]}
                      >
                        {m}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.label}>DATE (YYYY-MM-DD)</Text>
                <TextInput
                  value={txDate}
                  onChangeText={setTxDate}
                  placeholder="2026-12-02"
                  placeholderTextColor={COLORS.textDim}
                  style={styles.noteInput}
                />

                <Text style={styles.label}>NOTE (OPTIONAL)</Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add a note..."
                  placeholderTextColor={COLORS.textDim}
                  style={styles.noteInput}
                />

                <TouchableOpacity
                  onPress={handleSave}
                  disabled={submitting}
                  style={[
                    styles.saveBtn,
                    {
                      backgroundColor:
                        txType === "income" ? COLORS.primary : COLORS.danger,
                    },
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator
                      color={txType === "income" ? COLORS.black : COLORS.text}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.saveBtnText,
                        {
                          color:
                            txType === "income" ? COLORS.black : COLORS.text,
                        },
                      ]}
                    >
                      {editingTxId ? "UPDATE" : "SAVE"} {txType.toUpperCase()}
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: "900" },
  actionRow: { flexDirection: "row", gap: 10 },
  addBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
  },
  addBtnText: { fontSize: 12, fontWeight: "800", letterSpacing: 1 },
  filterBox: { padding: 16, paddingBottom: 8, gap: 10 },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 13 },
  tabsRow: { flexDirection: "row", gap: 8 },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterTabText: { color: COLORS.textMuted, fontSize: 11, fontWeight: "800" },
  filterTabTextActive: { color: COLORS.black },
  methodChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 6,
  },
  methodChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: "rgba(16, 185, 129, 0.14)",
  },
  methodChipText: { color: COLORS.textMuted, fontSize: 11, fontWeight: "600" },
  methodChipTextActive: { color: COLORS.primary, fontWeight: "800" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { padding: 16, paddingTop: 6, gap: 10 },
  emptyBox: {
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardSubtle,
  },
  emptyText: { color: COLORS.textMuted, fontSize: 13 },
  txCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    shadowColor: COLORS.black,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  txLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  txIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  txCat: { color: COLORS.text, fontSize: 14, fontWeight: "700" },
  txMeta: { color: COLORS.textDim, fontSize: 11, marginTop: 2 },
  txNote: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontStyle: "italic",
    marginTop: 2,
  },
  txRight: { alignItems: "flex-end", gap: 6, marginLeft: 8 },
  txAmt: { fontSize: 15, fontWeight: "900" },
  txActions: { flexDirection: "row", gap: 6 },
  iconBtn: {
    padding: 5,
    backgroundColor: COLORS.cardInner,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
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
    maxHeight: "90%",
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
    letterSpacing: 1.5,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  amountInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    fontSize: 28,
    fontWeight: "900",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
  },
  quickRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  quickChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickChipText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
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
  noteInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    marginBottom: 14,
  },
  saveBtn: { paddingVertical: 14, alignItems: "center", marginTop: 4 },
  saveBtnText: { fontSize: 13, fontWeight: "900", letterSpacing: 1.5 },
});
