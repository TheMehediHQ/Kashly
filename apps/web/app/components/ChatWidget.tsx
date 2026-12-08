"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth as useClerkAuth } from "@clerk/nextjs";
import axios from "axios";
import toast from "react-hot-toast";
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  Sparkles,
  Bot,
  User,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";
import { formatBDT, notifyKashlyDataUpdated } from "@/app/lib/kashlyEvents";

export interface ChatTransactionData {
  _id?: string;
  transactionType: "income" | "expense";
  amount: number;
  category: string;
  method: string;
  date: string;
  time?: string;
  note?: string;
}

export interface ChatAction {
  type:
    | "transaction_saved"
    | "transaction_updated"
    | "transaction_preview"
    | "auth_required"
    | "transaction_error"
    | "transaction_undone"
    | "transaction_dismissed";
  transaction?: ChatTransactionData;
  transactions?: ChatTransactionData[];
  remainingCredits?: number;
  message?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model" | "assistant";
  content: string;
  timestamp: Date;
  action?: ChatAction;
}

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: "welcome-msg",
  role: "model",
  content:
    "👋 **Hello! I'm Kashly AI.**\n\nYou can ask financial questions **or log transactions naturally** in Bangla, Banglish, or English—for example:\n* *\"আজ চা ৫০ টাকা ক্যাশে খরচ করেছি\"*\n* *\"Got 5000 freelance income via bKash\"*\n* *\"এই মাসে মোট কত খরচ হয়েছে?\"*",
  timestamp: new Date(),
};

const GUEST_SUGGESTED_PROMPTS = [
  "💡 How do I set up a budget in Kashly?",
  "📊 Explain the 50/30/20 budgeting rule",
  "💰 How do I reduce my monthly expenses?",
  "💳 What's the best way to build an emergency fund?",
];

const AUTH_SUGGESTED_PROMPTS = [
  "☕ আজ চা ৫০ টাকা ক্যাশে খরচ করেছি",
  "🛒 Paid 1200 for Groceries via bKash",
  "📊 এই মাসে মোট কত খরচ হয়েছে?",
  "💵 Got 5000 freelancing income via Bank",
];

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lineIdx} className="h-1.5" />;

        if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
          return <hr key={lineIdx} className="border-[#26332D] my-2" />;
        }

        if (trimmed.startsWith("#### ")) {
          return (
            <h5
              key={lineIdx}
              className="text-white font-semibold text-xs tracking-wide uppercase mt-2 mb-1"
            >
              {formatInline(trimmed.slice(5))}
            </h5>
          );
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={lineIdx}
              className="text-white font-bold text-sm tracking-wide mt-2.5 mb-1 flex items-center gap-1.5"
            >
              {formatInline(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={lineIdx}
              className="text-white font-bold text-base tracking-wide mt-3 mb-1.5"
            >
              {formatInline(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith("# ")) {
          return (
            <h2
              key={lineIdx}
              className="text-[#2DD4BF] font-bold text-base tracking-wide mt-3.5 mb-2"
            >
              {formatInline(trimmed.slice(2))}
            </h2>
          );
        }

        if (trimmed.startsWith("* ") || trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
          const itemText = trimmed.slice(2);
          return (
            <div key={lineIdx} className="flex items-start space-x-2 pl-1 my-0.5">
              <span className="text-[#2DD4BF] font-bold mt-1 text-xs">•</span>
              <span className="flex-1 text-zinc-200">{formatInline(itemText)}</span>
            </div>
          );
        }

        const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numberedMatch) {
          return (
            <div key={lineIdx} className="flex items-start space-x-2 pl-1 mt-1.5 mb-0.5">
              <span className="text-[#2DD4BF] font-bold text-xs mt-0.5">
                {numberedMatch[1]}.
              </span>
              <span className="flex-1 font-medium text-white">
                {formatInline(numberedMatch[2])}
              </span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="text-zinc-300">
            {formatInline(line)}
          </p>
        );
      })}
    </div>
  );
}

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|\*[^*]+\*|`.*?`)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="italic text-zinc-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="bg-[#1B241F] px-1.5 py-0.5 font-mono text-xs text-[#2DD4BF]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export default function ChatWidget() {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");
  const { isSignedIn, getToken } = useClerkAuth();
  const { user, setUser } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const msgCounterRef = useRef(0);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom("auto");
      setTimeout(() => textareaRef.current?.focus(), 150);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom("smooth");
  }, [messages, isLoading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const getLocalDateString = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const getLocalTimeString = () => {
    return new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = (textToSend || inputValue).trim();
    if (!messageText || isLoading) return;

    setError(null);
    setInputValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    msgCounterRef.current += 1;
    const userMessage: ChatMessage = {
      id: `user-${msgCounterRef.current}`,
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const history = newMessages.slice(0, -1).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (isSignedIn) {
        try {
          const token = await getToken();
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
        } catch {
          // ignore token fetch error
        }
      }

      const res = await fetch(`${apiBase}/api/chat`, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          message: messageText,
          history,
          autoSave,
          clientDate: getLocalDateString(),
          clientTime: getLocalTimeString(),
        }),
      });

      const rawText = await res.text();
      let data: {
        success?: boolean;
        reply?: string;
        error?: string;
        action?: ChatAction;
      } = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          res.status >= 500
            ? "AI server timed out or returned an unexpected error. Please try again."
            : rawText || "Unexpected response from server."
        );
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to receive a response from AI.");
      }

      const action: ChatAction | undefined = data.action;

      if (action?.type === "transaction_saved") {
        if (typeof action.remainingCredits === "number" && user) {
          setUser({ ...user, credits: action.remainingCredits });
        }
        notifyKashlyDataUpdated();
        const savedCount = action.transactions?.length || 1;
        toast.success(
          savedCount > 1
            ? `${savedCount} transactions saved via Kashly AI`
            : "Transaction saved via Kashly AI"
        );
      } else if (action?.type === "transaction_updated") {
        notifyKashlyDataUpdated();
        toast.success("Transaction updated via Kashly AI");
      }

      msgCounterRef.current += 1;
      const botMessage: ChatMessage = {
        id: `model-${msgCounterRef.current}`,
        role: "model",
        content: data.reply || "No response received.",
        timestamp: new Date(),
        action,
      };

      setMessages((prev) => [...prev, botMessage]);
      if (!isOpen) setHasUnread(true);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(errMsg);
    } finally {
      setIsLoading(false);
      if (window.innerWidth > 640) {
        setTimeout(() => textareaRef.current?.focus(), 100);
      }
    }
  };

  const handleConfirmPreview = async (messageId: string, tx: ChatTransactionData) => {
    setBusyActionId(messageId);
    try {
      const token = isSignedIn ? await getToken() : null;
      const res = await axios.post(`${apiBase}/api/transactions`, tx, {
        withCredentials: true,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (res.data?.success) {
        if (typeof res.data.remainingCredits === "number" && user) {
          setUser({ ...user, credits: res.data.remainingCredits });
        } else if (user) {
          setUser({ ...user, credits: Math.max(0, (user.credits ?? 1) - 1) });
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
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
        notifyKashlyDataUpdated();
        toast.success("Transaction saved!");
      }
    } catch (err) {
      const errMsg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : "Failed to save transaction";
      toast.error(errMsg);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleUndoTransaction = async (messageId: string, txId?: string) => {
    if (!txId) return;
    setBusyActionId(messageId);
    try {
      const token = isSignedIn ? await getToken() : null;
      const res = await axios.delete(`${apiBase}/api/transactions/${txId}`, {
        withCredentials: true,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.data?.success) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId && m.action
              ? {
                  ...m,
                  action: {
                    ...m.action,
                    type: "transaction_undone",
                  },
                }
              : m
          )
        );
        notifyKashlyDataUpdated();
        toast.success("Transaction removed");
      }
    } catch {
      toast.error("Failed to remove transaction");
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDismissPreview = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.action
          ? {
              ...m,
              action: {
                ...m.action,
                type: "transaction_dismissed",
              },
            }
          : m
      )
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([{ ...INITIAL_WELCOME_MESSAGE, timestamp: new Date() }]);
    setError(null);
  };

  const prompts = isSignedIn ? AUTH_SUGGESTED_PROMPTS : GUEST_SUGGESTED_PROMPTS;

  return (
    <div
      className={`fixed right-4 sm:right-6 z-50 flex flex-col items-end ${
        isDashboard ? "bottom-20 md:bottom-6" : "bottom-6"
      }`}
    >
      {/* ── Chat Modal ── */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Kashly AI Chatbot"
          className="
            fixed sm:absolute bottom-0 right-0 sm:bottom-16 sm:right-0
            w-full sm:w-[420px] h-[85vh] sm:h-[600px] sm:max-h-[82vh]
            flex flex-col
            bg-[#0A0E0C] text-zinc-100
            border border-[#26332D] 
            shadow-2xl shadow-black/80
            backdrop-blur-md overflow-hidden
            animate-in fade-in zoom-in-95 duration-200
          "
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#26332D] bg-[#0D1210]">
            <div className="flex items-center space-x-3">
              <div className="relative flex items-center justify-center w-9 h-9 bg-gradient-to-tr from-[#2DD4BF] to-[#5EEAD4] text-black shadow-md shadow-[#2DD4BF]/20">
                <Sparkles className="w-5 h-5 fill-current" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[#0A0E0C]" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-sm font-semibold text-white tracking-wide">
                    Kashly AI
                  </h3>
                  <span className="bg-[#2DD4BF]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#2DD4BF] border border-[#2DD4BF]/20">
                    Smart Entry
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  {isSignedIn
                    ? "Chat or log income/expenses in any language"
                    : "Smart Personal Finance Assistant"}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              {isSignedIn && (
                <button
                  type="button"
                  onClick={() => setAutoSave((prev) => !prev)}
                  title={
                    autoSave
                      ? "Auto-save ON: AI saves transactions immediately"
                      : "Preview Mode: AI asks confirmation before saving"
                  }
                  className={`px-2 py-1 text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                    autoSave
                      ? "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30"
                      : "bg-[#121815] text-zinc-400 border-[#26332D]"
                  }`}
                >
                  {autoSave ? "Auto-Save" : "Preview"}
                </button>
              )}
              <button
                type="button"
                onClick={handleClearChat}
                title="Reset conversation"
                className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-[#1B241F] transition-colors cursor-pointer"
                aria-label="Clear chat"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-[#1B241F] transition-colors cursor-pointer"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
            {messages.map((message) => {
              const isUser = message.role === "user";
              const action = message.action;
              const tx = action?.transaction;
              const isActionBusy = busyActionId === message.id;

              return (
                <div
                  key={message.id}
                  className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="flex-shrink-0 w-7 h-7 bg-[#1B241F] flex items-center justify-center text-[#2DD4BF] border border-[#26332D] mb-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`
                      max-w-[85%] px-4 py-3 text-sm
                      ${
                        isUser
                          ?"bg-[#2DD4BF] text-black font-medium shadow-md shadow-[#2DD4BF]/10"
                          :"bg-[#121815] text-zinc-200 border border-[#26332D] shadow-sm"
                      }
                    `}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed select-text">
                        {message.content}
                      </p>
                    ) : (
                      <MarkdownRenderer content={message.content} />
                    )}

                    {/* Action Card(s): Saved / Preview / Auth Required / Undone */}
                    {action && (action.transactions?.length ? action.transactions : tx ? [tx] : []).map((itemTx, txIdx) => (
                      <div key={itemTx._id || `${message.id}-tx-${txIdx}`} className="mt-3 border border-white/10 bg-[#0A0E0C] p-3 text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              itemTx.transactionType === "income"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-rose-500/15 text-rose-400"
                            }`}
                          >
                            {itemTx.transactionType === "income" ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : (
                              <ArrowDownLeft className="w-3 h-3" />
                            )}
                            {itemTx.transactionType}
                          </span>
                          <span className="font-mono text-[10px] text-zinc-400">
                            {itemTx.date}
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate">
                              {itemTx.category}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {itemTx.method}
                              {itemTx.note ? ` • ${itemTx.note}` : ""}
                            </p>
                          </div>
                          <p
                            className={`text-base font-extrabold font-mono shrink-0 ${
                              itemTx.transactionType === "income"
                                ? "text-[#10B981]"
                                : "text-rose-400"
                            }`}
                          >
                            {itemTx.transactionType === "income" ? "+" : "-"}
                            {formatBDT(itemTx.amount)}
                          </p>
                        </div>

                        {(action.type === "transaction_saved" || action.type === "transaction_updated") && (
                          <div className="flex items-center justify-between pt-2 border-t border-white/10">
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {action.type === "transaction_updated" ? "Updated in Wallet" : "Saved to Wallet"}
                            </span>
                            {itemTx._id && action.type === "transaction_saved" && (
                              <button
                                type="button"
                                disabled={isActionBusy}
                                onClick={() => handleUndoTransaction(message.id, itemTx._id)}
                                className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 font-medium cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                {isActionBusy ? "Removing..." : "Undo"}
                              </button>
                            )}
                          </div>
                        )}

                        {action.type === "transaction_undone" && (
                          <p className="pt-2 border-t border-white/10 text-[11px] text-zinc-500 italic">
                            Transaction removed from wallet.
                          </p>
                        )}

                        {action.type === "transaction_preview" && (
                          <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                            <button
                              type="button"
                              disabled={isActionBusy}
                              onClick={() => handleConfirmPreview(message.id, itemTx)}
                              className="flex-1 py-1.5 px-3 bg-[#10B981] text-black font-semibold text-xs hover:bg-[#059669] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isActionBusy ? "Saving..." : "Confirm & Save"}
                            </button>
                            <button
                              type="button"
                              disabled={isActionBusy}
                              onClick={() => handleDismissPreview(message.id)}
                              className="py-1.5 px-2.5 bg-white/5 text-zinc-300 hover:bg-white/10 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}

                        {action.type === "transaction_dismissed" && (
                          <p className="pt-2 border-t border-white/10 text-[11px] text-zinc-500 italic">
                            Cancelled.
                          </p>
                        )}

                        {action.type === "auth_required" && (
                          <div className="pt-2 border-t border-white/10">
                            <Link
                              href="/login"
                              onClick={() => setIsOpen(false)}
                              className="block w-full text-center py-1.5 px-3 bg-[#2DD4BF] text-black font-semibold text-xs hover:bg-[#14B8A6] transition-colors"
                            >
                              Sign in to Save Transaction
                            </Link>
                          </div>
                        )}
                      </div>
                    ))}

                    <div
                      className={`text-[10px] mt-1.5 flex justify-end font-normal ${
                        isUser ? "text-zinc-800/80" : "text-zinc-500"
                      }`}
                    >
                      {new Date(message.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>

                  {isUser && (
                    <div className="flex-shrink-0 w-7 h-7 bg-[#1B241F] flex items-center justify-center text-zinc-300 border border-[#26332D] mb-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Quick suggested prompt pills */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-2">
                <p className="text-[11px] font-medium text-zinc-400 mb-2 px-1">
                  {isSignedIn ? "Try quick commands:" : "Suggested topics:"}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {prompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      className="text-left text-xs bg-[#121815] hover:bg-[#1B241F] text-zinc-300 hover:text-white border border-[#26332D] hover:border-[#2DD4BF]/40 px-3 py-2 transition-all cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing state */}
            {isLoading && (
              <div className="flex items-end gap-2 justify-start">
                <div className="flex-shrink-0 w-7 h-7 bg-[#1B241F] flex items-center justify-center text-[#2DD4BF] border border-[#26332D] mb-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-[#121815] border border-[#26332D] px-4 py-3 shadow-sm flex items-center space-x-2">
                  <div className="flex space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-bounce" />
                  </div>
                  <span className="text-xs text-zinc-400 pl-1">
                    Kashly AI is thinking...
                  </span>
                </div>
              </div>
            )}

            {/* Error banner */}
            {error && (
              <div className="flex items-start gap-2 bg-rose-950/40 border border-rose-800/50 p-3 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold text-rose-200">Error</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="p-3 border-t border-[#26332D] bg-[#0D1210]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-end gap-2"
            >
              <div className="relative flex-1">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isSignedIn
                      ? 'e.g. "আজ চা ৫০ টাকা ক্যাশে খরচ করেছি"'
                      : "Ask Kashly AI anything... (Enter to send)"
                  }
                  rows={1}
                  disabled={isLoading}
                  className="w-full resize-none bg-[#121815] text-zinc-100 placeholder-zinc-500 border border-[#26332D] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#2DD4BF] focus:border-[#2DD4BF] transition-colors disabled:opacity-50"
                  style={{ maxHeight: "120px" }}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                title="Send message"
                className={`
                  flex items-center justify-center w-10 h-10 transition-all cursor-pointer flex-shrink-0
                  ${
                    inputValue.trim() && !isLoading
                      ? "bg-[#2DD4BF] hover:bg-[#14B8A6] text-black shadow-md shadow-[#2DD4BF]/20"
                      : "bg-[#1B241F] text-zinc-500 cursor-not-allowed opacity-60"
                  }
                `}
                aria-label="Send message"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
            <div className="mt-1.5 flex items-center justify-between px-1">
              <span className="text-[10px] text-zinc-500">
                Shift + Enter for new line
              </span>
              <span className="text-[10px] text-zinc-500">
                Powered by Gemini Flash
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── Floating Toggle Button ── */}
      <button
        type="button"
        onClick={() =>
          setIsOpen((prev) => {
            const next = !prev;
            if (next) setHasUnread(false);
            return next;
          })
        }
        aria-label={isOpen ? "Close AI chat" : "Open AI chat"}
        aria-expanded={isOpen}
        className="
          relative flex items-center justify-center
          w-13 h-13 sm:w-14 sm:h-14 rounded-full
          bg-[#2DD4BF] hover:bg-[#14B8A6] text-black
          shadow-lg shadow-[#2DD4BF]/30
          transition-transform hover:scale-105 active:scale-95 duration-200
          cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/60 focus:ring-offset-2 focus:ring-offset-[#0A0E0C]
        "
      >
        {isOpen ? (
          <X className="w-6 h-6 transition-transform duration-200" />
        ) : (
          <MessageSquare className="w-6 h-6 transition-transform duration-200" />
        )}

        {/* Unread indicator */}
        {hasUnread && !isOpen && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5EEAD4] opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-[#2DD4BF] ring-2 ring-[#0A0E0C]" />
          </span>
        )}
      </button>
    </div>
  );
}
