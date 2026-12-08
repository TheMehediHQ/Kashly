import React, { useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import { useApp } from "../../lib/AppContext";
import { COLORS, formatBDT } from "../../lib/theme";

interface ChatTx {
  _id?: string;
  transactionType: "income" | "expense";
  amount: number;
  category: string;
  method: string;
  date: string;
  note?: string;
}

interface ChatAction {
  type:
    | "transaction_saved"
    | "transaction_updated"
    | "transaction_preview"
    | "transaction_undone"
    | "transaction_error";
  transaction?: ChatTx;
  transactions?: ChatTx[];
  remainingCredits?: number;
}

interface ChatMsg {
  id: string;
  role: "user" | "model";
  content: string;
  action?: ChatAction;
}

const QUICK_PROMPTS = [
  "আজ চা ৫০ টাকা ক্যাশে খরচ করেছি",
  "Paid 500 for Groceries via bKash",
  "এই মাসে মোট কত খরচ হয়েছে?",
];

export default function ChatTab() {
  const { user, setUser, triggerRefresh } = useApp();
  const listRef = useRef<FlatList<ChatMsg>>(null);
  const seqRef = useRef(1);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "model",
      content:
        'Hi! I am Kashly AI.\n\nType any expense or income naturally in Bangla, Banglish, or English (e.g. "আজ চা ৫০ টাকা ক্যাশে খরচ করেছি") and I will save it directly to your wallet!',
    },
  ]);
  const [input, setInput] = useState("");
  const [autoSave, setAutoSave] = useState(true);
  const [sending, setSending] = useState(false);

  const sendMessage = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || sending) return;

    if (!preset) setInput("");

    seqRef.current += 1;
    const userMsg: ChatMsg = {
      id: `u-${seqRef.current}`,
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    try {
      const now = new Date();
      const clientDate = now.toISOString().split("T")[0];
      const clientTime = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

      const res = await api.post("/api/chat", {
        message: text,
        history: nextHistory.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        autoSave,
        clientDate,
        clientTime,
      });

      const action: ChatAction | undefined = res.data?.action;
      if (action?.type === "transaction_saved") {
        if (typeof action.remainingCredits === "number" && user) {
          setUser({ ...user, credits: action.remainingCredits });
        }
        triggerRefresh();
      } else if (action?.type === "transaction_updated") {
        triggerRefresh();
      }

      seqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${seqRef.current}`,
          role: "model",
          content: (res.data?.reply || "Done.").replace(/\*\*/g, ""),
          action,
        },
      ]);
    } catch (err: unknown) {
      const errMsg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error || "Could not reach Kashly AI. Check your API URL/connection.";
      seqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${seqRef.current}`,
          role: "model",
          content: `Error: ${errMsg}`,
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const handleUndo = async (msgId: string, txId?: string) => {
    if (!txId) return;
    try {
      await api.delete(`/api/transactions/${txId}`);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.action
            ? { ...m, action: { ...m.action, type: "transaction_undone" } }
            : m
        )
      );
      triggerRefresh();
    } catch {
      Alert.alert("Error", "Failed to undo transaction.");
    }
  };

  const handleConfirmPreview = async (msgId: string, tx: ChatTx) => {
    try {
      const res = await api.post("/api/transactions", tx);
      if (res.data?.success) {
        if (typeof res.data.remainingCredits === "number" && user) {
          setUser({ ...user, credits: res.data.remainingCredits });
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  action: {
                    type: "transaction_saved",
                    transaction: res.data.data || tx,
                    remainingCredits: res.data.remainingCredits,
                  },
                }
              : m
          )
        );
        triggerRefresh();
      }
    } catch {
      Alert.alert("Error", "Could not save transaction.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.botBadge}>
              <Ionicons name="sparkles" size={16} color={COLORS.black} />
            </View>
            <View>
              <Text style={styles.title}>Kashly AI</Text>
              <Text style={styles.subtitle}>Natural Language Smart Entry</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setAutoSave((p) => !p)}
            style={[
              styles.modeBtn,
              autoSave && { borderColor: COLORS.primary },
            ]}
          >
            <Text
              style={[
                styles.modeBtnText,
                autoSave && { color: COLORS.primary },
              ]}
            >
              {autoSave ? "Auto-Save" : "Preview"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          ListFooterComponent={
            messages.length === 1 && !sending ? (
              <View style={styles.promptsBox}>
                <Text style={styles.promptsTitle}>TRY SAYING:</Text>
                {QUICK_PROMPTS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => sendMessage(p)}
                    style={styles.promptPill}
                  >
                    <Text style={styles.promptText}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : sending ? (
              <View style={styles.thinkingRow}>
                <ActivityIndicator size="small" color={COLORS.secondary} />
                <Text style={styles.thinkingText}>Kashly AI is thinking...</Text>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const isUser = item.role === "user";
            const tx = item.action?.transaction;
            return (
              <View
                style={[
                  styles.bubbleWrap,
                  isUser ? styles.bubbleRight : styles.bubbleLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isUser ? styles.userBubble : styles.botBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.msgText,
                      isUser && { color: COLORS.black, fontWeight: "600" },
                    ]}
                  >
                    {item.content}
                  </Text>

                  {item.action && (item.action.transactions?.length ? item.action.transactions : tx ? [tx] : []).map((itemTx, txIdx) => (
                    <View key={itemTx._id || `${item.id}-tx-${txIdx}`} style={styles.txPreview}>
                      <View style={styles.txPreviewTop}>
                        <Text
                          style={[
                            styles.txTag,
                            {
                              color:
                                itemTx.transactionType === "income"
                                  ? COLORS.primary
                                  : COLORS.danger,
                            },
                          ]}
                        >
                          {itemTx.transactionType.toUpperCase()}
                        </Text>
                        <Text style={styles.txDate}>{itemTx.date}</Text>
                      </View>
                      <View style={styles.txPreviewMid}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.txCat}>{itemTx.category}</Text>
                          <Text style={styles.txMethod}>
                            {itemTx.method}
                            {itemTx.note ? ` • ${itemTx.note}` : ""}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.txAmt,
                            {
                              color:
                                itemTx.transactionType === "income"
                                  ? COLORS.primary
                                  : COLORS.danger,
                            },
                          ]}
                        >
                          {itemTx.transactionType === "income" ? "+" : "-"}
                          {formatBDT(itemTx.amount)}
                        </Text>
                      </View>

                      {(item.action!.type === "transaction_saved" || item.action!.type === "transaction_updated") && (
                        <View style={styles.txPreviewBottom}>
                          <Text style={styles.savedLabel}>
                            {item.action!.type === "transaction_updated" ? "✓ Updated" : "✓ Saved"}
                          </Text>
                          {itemTx._id && item.action!.type === "transaction_saved" && (
                            <TouchableOpacity
                              onPress={() => handleUndo(item.id, itemTx._id)}
                            >
                              <Text style={styles.undoLabel}>Undo</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}

                      {item.action!.type === "transaction_undone" && (
                        <Text style={styles.undoneLabel}>Removed</Text>
                      )}

                      {item.action!.type === "transaction_preview" && (
                        <TouchableOpacity
                          onPress={() => handleConfirmPreview(item.id, itemTx)}
                          style={styles.confirmBtn}
                        >
                          <Text style={styles.confirmBtnText}>
                            Confirm &amp; Save
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            );
          }}
        />

        {/* Input */}
        <View style={styles.inputBar}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder='e.g. "আজ চা ৫০ টাকা ক্যাশে খরচ করেছি"'
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
            multiline
          />
          <TouchableOpacity
            onPress={() => sendMessage()}
            disabled={sending || !input.trim()}
            style={[
              styles.sendBtn,
              (!input.trim() || sending) && { opacity: 0.45 },
            ]}
          >
            <Ionicons name="send" size={16} color={COLORS.black} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.cardInner,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  botBadge: {
    width: 34,
    height: 34,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: COLORS.text, fontSize: 16, fontWeight: "900" },
  subtitle: { color: COLORS.textMuted, fontSize: 11 },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeBtnText: { color: COLORS.textMuted, fontSize: 11, fontWeight: "700" },
  listContent: { padding: 16, gap: 12 },
  bubbleWrap: { flexDirection: "row" },
  bubbleRight: { justifyContent: "flex-end" },
  bubbleLeft: { justifyContent: "flex-start" },
  bubble: { maxWidth: "86%", padding: 13 },
  userBubble: { backgroundColor: COLORS.secondary },
  botBubble: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  msgText: { color: COLORS.text, fontSize: 14, lineHeight: 20 },
  txPreview: {
    marginTop: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 6,
  },
  txPreviewTop: { flexDirection: "row", justifyContent: "space-between" },
  txTag: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  txDate: { color: COLORS.textDim, fontSize: 10 },
  txPreviewMid: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  txCat: { color: COLORS.text, fontSize: 14, fontWeight: "800" },
  txMethod: { color: COLORS.textMuted, fontSize: 11 },
  txAmt: { fontSize: 16, fontWeight: "900" },
  txPreviewBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  savedLabel: { color: COLORS.primary, fontSize: 11, fontWeight: "700" },
  undoLabel: { color: COLORS.danger, fontSize: 11, fontWeight: "700" },
  undoneLabel: { color: COLORS.textDim, fontSize: 11, fontStyle: "italic" },
  confirmBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    alignItems: "center",
  },
  confirmBtnText: { color: COLORS.black, fontSize: 12, fontWeight: "800" },
  promptsBox: { marginTop: 8, gap: 8 },
  promptsTitle: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  promptPill: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  promptText: { color: COLORS.text, fontSize: 12 },
  thinkingRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 6 },
  thinkingText: { color: COLORS.textMuted, fontSize: 12 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.cardInner,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
});
