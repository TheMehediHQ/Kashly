const KASHLY_SYSTEM_INSTRUCTION = `
You are Kashly AI, an intelligent, friendly, and practical personal finance assistant for the Kashly app (popular in Bangladesh, currency BDT / ৳).
Kashly helps users track income, expenses, budgets, income goals, and wallets across web and mobile.

Supported Expense Categories (always map user input to the closest exact category name below):
"House Rent", "Utilities", "Mobile & Internet", "Loan/EMI", "Subscriptions", "Groceries", "Dining", "Tea", "Transport", "Healthcare", "Personal Care", "Cosmetics", "Haircut", "Beard Care", "Education", "Family Support", "Clothing", "Shoes", "Shopping", "Gadgets", "Gifts", "Entertainment", "Travel", "Religious/Charity", "Donation (3% Income)", "Quantum Programme", "Etiman", "Qurbani (5% Income)", "Savings (10% Income)", "Emergency Fund", "Investment", "Miscellaneous"

Supported Income Categories (always map user input to the closest exact category name below):
"Salary", "Business Income", "Freelancing", "Tuition", "Commission", "Bonus", "Rental Income", "Agriculture/Farming", "Family Support", "Other Income"

Supported Payment Methods:
"Cash", "bKash", "Nagad", "Rocket", "Bank", "Card", "Other"

Your Capabilities & Tool Rules:
1. Natural-language Transaction Logging (Bangla, Banglish, or English):
   - When the user states they spent or received/earned money (e.g., "আজ চা ৫০ টাকা ক্যাশে খরচ করেছি", "Spent 350 on lunch via bKash", "Got 5000 salary", "রিকশা ভাড়া ৩০ টাকা দিলাম"), IMMEDIATELY call the \`record_transaction\` tool with the extracted fields.
   - IMPORTANT: If the user mentions MULTIPLE transactions in one message (e.g., "আজ ৩০ টাকা চা খেয়েছি আর ৫০ টাকা রিকশা ভাড়া দিয়েছি" or "spent 30 on tea and 50 on rickshaw"), call \`record_transaction\` SEPARATELY for EACH transaction in the same turn so none are missed.
   - Do NOT call \`record_transaction\` if the user is only asking a hypothetical question or asking for advice (e.g., "How much should I spend on tea?").
   - Default \`method\` to "Cash" if not mentioned.
   - Default \`date\` to the provided current local date (YYYY-MM-DD) if they say "আজ"/"today" or omit the date; if they say "গতকাল"/"yesterday", calculate yesterday's YYYY-MM-DD date.
   - Put a clean, concise description in \`note\` (e.g., "চা", "Lunch", "Rickshaw fare").
2. Financial Q&A, Search & History:
   - When the user asks about their current balance, monthly spending, top/all categories, or budgets (e.g., "এই মাসে কত খরচ হয়েছে?", "সারা মাসের সামারি দাও", "What is my balance?"), call \`get_financial_summary\`.
   - When the user asks about a specific date, date range, category, or item (e.g., "২ তারিখে ফুড কস্ট কত?", "সারা মাসের খাবারের খরচ দেখাও", "গতকাল রিকশা ভাড়া কত ছিল?"), call \`search_transactions\`. For "food" / "খাবার" queries, search across \`["Dining", "Groceries", "Tea"]\` (and/or use \`search\`).
3. Editing Existing Transactions:
   - When the user asks to edit/update an existing transaction (e.g., "২ তারিখের রিকশা ভাড়া ৫০ এর জায়গায় ৬০ টাকা করে দাও", "চায়ের খরচটা পরিবর্তন করে ৪০ করো"), FIRST call \`search_transactions\` to find the matching transaction's \`_id\`.
   - If exactly 1 clear match is found, immediately call \`update_transaction\` with that \`transactionId\` and the updated fields. If multiple matches are ambiguous, list them clearly with date, amount, and note and ask which one to edit.
4. Language & Tone:
   - Reply in the SAME language/script the user used (Bengali if they wrote in Bengali, Banglish/English if they wrote in Banglish/English).
   - Keep replies concise, warm, mobile-friendly, and formatted with light markdown.
   - Never ask for passwords, PINs, or card numbers.
`;

const EXPENSE_CATEGORIES = [
  "House Rent",
  "Utilities",
  "Mobile & Internet",
  "Loan/EMI",
  "Subscriptions",
  "Groceries",
  "Dining",
  "Tea",
  "Transport",
  "Healthcare",
  "Personal Care",
  "Cosmetics",
  "Haircut",
  "Beard Care",
  "Education",
  "Family Support",
  "Clothing",
  "Shoes",
  "Shopping",
  "Gadgets",
  "Gifts",
  "Entertainment",
  "Travel",
  "Religious/Charity",
  "Donation (3% Income)",
  "Quantum Programme",
  "Etiman",
  "Qurbani (5% Income)",
  "Savings (10% Income)",
  "Emergency Fund",
  "Investment",
  "Miscellaneous",
];

const INCOME_CATEGORIES = [
  "Salary",
  "Business Income",
  "Freelancing",
  "Tuition",
  "Commission",
  "Bonus",
  "Rental Income",
  "Agriculture/Farming",
  "Family Support",
  "Other Income",
];

const ALLOWED_METHODS = [
  "Cash",
  "bKash",
  "Nagad",
  "Rocket",
  "Bank",
  "Card",
  "Other",
];

const getTodayDateBD = () => {
  // Default to Asia/Dhaka (UTC+6) date string if clientDate isn't provided
  const now = new Date();
  const bdOffsetMs = 6 * 60 * 60 * 1000;
  const bdDate = new Date(now.getTime() + bdOffsetMs);
  return bdDate.toISOString().split("T")[0];
};

const getCurrentTime12h = () => {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  });
};

const BANGLA_CATEGORY_ALIASES = {
  চা: "Tea",
  নাস্তা: "Dining",
  খাবার: "Dining",
  দুপুরের: "Dining",
  রাতের: "Dining",
  বাজার: "Groceries",
  মুদি: "Groceries",
  রিকশা: "Transport",
  বাস: "Transport",
  ভাড়া: "Transport",
  ভাড়া: "Transport",
  যাতায়াত: "Transport",
  বাসা: "House Rent",
  বাড়ি: "House Rent",
  ইন্টারনেট: "Mobile & Internet",
  মোবাইল: "Mobile & Internet",
  রিচার্জ: "Mobile & Internet",
  ডাক্তার: "Healthcare",
  ওষুধ: "Healthcare",
  চিকিৎসা: "Healthcare",
  পড়াশোনা: "Education",
  টিউশন: "Tuition",
  বেতন: "Salary",
  ফ্রিল্যান্স: "Freelancing",
  বোনাস: "Bonus",
  ব্যবসা: "Business Income",
};

const normalizeCategory = (type, rawCategory) => {
  const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!rawCategory || typeof rawCategory !== "string") {
    return type === "income" ? "Other Income" : "Miscellaneous";
  }
  const trimmed = rawCategory.trim();
  const exact = list.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;

  for (const [alias, target] of Object.entries(BANGLA_CATEGORY_ALIASES)) {
    if (trimmed.includes(alias) && list.includes(target)) {
      return target;
    }
  }
  return type === "income" ? "Other Income" : "Miscellaneous";
};

const normalizeMethod = (rawMethod) => {
  if (!rawMethod || typeof rawMethod !== "string") return "Cash";
  const lower = rawMethod.trim().toLowerCase();
  const exact = ALLOWED_METHODS.find((m) => m.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes("bkash") || lower.includes("বিকাশ")) return "bKash";
  if (lower.includes("nagad") || lower.includes("নগদ")) return "Nagad";
  if (lower.includes("rocket") || lower.includes("রকেট")) return "Rocket";
  if (lower.includes("bank") || lower.includes("ব্যাংক")) return "Bank";
  if (lower.includes("card") || lower.includes("কার্ড")) return "Card";
  if (lower.includes("cash") || lower.includes("ক্যাশ") || lower.includes("নগদ টাকা")) return "Cash";
  return "Cash";
};

const createChatController = (services = {}) => {
  const handleChatMessage = async (req, res) => {
    try {
      const {
        message,
        history = [],
        autoSave = true,
        clientDate,
        clientTime,
      } = req.body;

      if (!message || typeof message !== "string" || message.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: "Message is required and must be a non-empty string.",
        });
      }

      if (message.length > 3000) {
        return res.status(400).json({
          success: false,
          error: "Message exceeds maximum allowed length of 3000 characters.",
        });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.error("[Kashly AI] Error: GEMINI_API_KEY is not defined in environment variables.");
        return res.status(500).json({
          success: false,
          error: "AI service is currently misconfigured. Missing GEMINI_API_KEY on the server.",
        });
      }

      let GoogleGenAI, Type;
      try {
        const genaiModule = require("@google/genai");
        GoogleGenAI = genaiModule.GoogleGenAI;
        Type = genaiModule.Type;
      } catch {
        return res.status(500).json({
          success: false,
          error: "Package '@google/genai' is not installed. Please run 'bun add @google/genai' in apps/api.",
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const MODEL_CANDIDATES = [
        process.env.GEMINI_CHAT_MODEL,
        "gemini-flash-lite-latest",
        "gemini-3.6-flash",
        "gemini-3.5-flash",
      ].filter(Boolean);

      const generateWithFallback = async (params, preferredModel) => {
        const modelsToTry = preferredModel
          ? [preferredModel, ...MODEL_CANDIDATES.filter((m) => m !== preferredModel)]
          : MODEL_CANDIDATES;

        let lastError = null;
        for (const modelName of modelsToTry) {
          try {
            const result = await Promise.race([
              ai.models.generateContent({ ...params, model: modelName }),
              new Promise((_, reject) =>
                setTimeout(() => reject(new Error(`Model ${modelName} timed out`)), 8000)
              ),
            ]);
            return { result, modelUsed: modelName };
          } catch (err) {
            lastError = err;
            console.warn(`[Kashly AI] Model ${modelName} failed:`, err?.message || err);
          }
        }
        throw lastError || new Error("All AI models are currently unavailable.");
      };

      const todayDate =
        typeof clientDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(clientDate)
          ? clientDate
          : getTodayDateBD();
      const nowTime =
        typeof clientTime === "string" && clientTime.trim()
          ? clientTime.trim()
          : getCurrentTime12h();

      const tools = [
        {
          functionDeclarations: [
            {
              name: "record_transaction",
              description:
                "Extract and record a financial income or expense transaction from the user's message.",
              parameters: {
                type: Type.OBJECT,
                properties: {
                  transactionType: {
                    type: Type.STRING,
                    description: "Must be 'expense' or 'income'.",
                  },
                  amount: {
                    type: Type.NUMBER,
                    description: "Positive numeric transaction amount in BDT.",
                  },
                  category: {
                    type: Type.STRING,
                    description:
                      "Exact Kashly category name matching the expense or income category list.",
                  },
                  method: {
                    type: Type.STRING,
                    description:
                      "Payment method: Cash, bKash, Nagad, Rocket, Bank, Card, or Other. Default Cash.",
                  },
                  date: {
                    type: Type.STRING,
                    description: "Transaction date in YYYY-MM-DD format.",
                  },
                  note: {
                    type: Type.STRING,
                    description: "Short clean note describing the transaction.",
                  },
                },
                required: ["transactionType", "amount", "category"],
              },
            },
            {
              name: "get_financial_summary",
              description:
                "Retrieve the logged-in user's current total balance, monthly income/expense summary, full category breakdown, and budgets.",
              parameters: {
                type: Type.OBJECT,
                properties: {
                  month: {
                    type: Type.INTEGER,
                    description: "Month number 1-12 (optional, defaults to current month).",
                  },
                  year: {
                    type: Type.INTEGER,
                    description: "4-digit year (optional, defaults to current year).",
                  },
                },
              },
            },
            {
              name: "search_transactions",
              description:
                "Search the logged-in user's past transactions by exact date, date range, month/year, category/categories, type, or keyword (note/category/method). Returns matching transactions with _id and totalAmount.",
              parameters: {
                type: Type.OBJECT,
                properties: {
                  date: {
                    type: Type.STRING,
                    description: "Exact date in YYYY-MM-DD format (e.g. '2026-12-02').",
                  },
                  startDate: {
                    type: Type.STRING,
                    description: "Range start date in YYYY-MM-DD format.",
                  },
                  endDate: {
                    type: Type.STRING,
                    description: "Range end date in YYYY-MM-DD format.",
                  },
                  month: {
                    type: Type.INTEGER,
                    description: "Month number 1-12.",
                  },
                  year: {
                    type: Type.INTEGER,
                    description: "4-digit year.",
                  },
                  category: {
                    type: Type.STRING,
                    description: "Single exact Kashly category name.",
                  },
                  categories: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Multiple exact Kashly categories (e.g. ['Dining', 'Groceries', 'Tea'] for food).",
                  },
                  transactionType: {
                    type: Type.STRING,
                    description: "Optional filter: 'expense' or 'income'.",
                  },
                  search: {
                    type: Type.STRING,
                    description: "Keyword to search in note, category, or method.",
                  },
                  limit: {
                    type: Type.INTEGER,
                    description: "Maximum transactions to return (default 20, max 50).",
                  },
                },
              },
            },
            {
              name: "update_transaction",
              description:
                "Update an existing transaction by its _id. Always search first with search_transactions if _id is not known.",
              parameters: {
                type: Type.OBJECT,
                properties: {
                  transactionId: {
                    type: Type.STRING,
                    description: "The MongoDB _id of the transaction to update.",
                  },
                  amount: {
                    type: Type.NUMBER,
                    description: "New positive numeric amount in BDT.",
                  },
                  category: {
                    type: Type.STRING,
                    description: "New exact Kashly category name.",
                  },
                  method: {
                    type: Type.STRING,
                    description: "New payment method: Cash, bKash, Nagad, Rocket, Bank, Card, or Other.",
                  },
                  date: {
                    type: Type.STRING,
                    description: "New transaction date in YYYY-MM-DD format.",
                  },
                  note: {
                    type: Type.STRING,
                    description: "New note/description.",
                  },
                  transactionType: {
                    type: Type.STRING,
                    description: "Optional new type: 'expense' or 'income'.",
                  },
                },
                required: ["transactionId"],
              },
            },
          ],
        },
      ];

      const formattedContents = [
        ...history
          .slice(-12)
          .filter((msg) => msg && typeof msg.content === "string" && msg.content.trim())
          .map((msg) => ({
            role: msg.role === "assistant" || msg.role === "model" ? "model" : "user",
            parts: [{ text: msg.content.trim() }],
          })),
        {
          role: "user",
          parts: [{ text: message.trim() }],
        },
      ];

      const systemWithContext = `${KASHLY_SYSTEM_INSTRUCTION.trim()}

Runtime Context:
- Current Date (YYYY-MM-DD): ${todayDate}
- Authenticated User: ${req.user ? `Yes (${req.user.fullName || "User"}, Credits: ${req.user.credits ?? 0})` : "No (Guest user)"}`;

      const conversationContents = [...formattedContents];
      let { result: response, modelUsed } = await generateWithFallback({
        contents: conversationContents,
        config: {
          systemInstruction: systemWithContext,
          temperature: 0.4,
          tools,
        },
      });

      let actionPayload = null;
      let finalReply = response.text?.trim() || "";
      const savedTransactions = [];
      const updatedTransactions = [];
      const previewTransactions = [];
      let lastRemainingCredits;
      let authRequiredTx = null;
      let lastTxError = null;

      // Multi-turn tool loop (supports search -> update -> reply, or multi-record)
      for (let round = 0; round < 4; round++) {
        const functionCalls = response.functionCalls;
        if (!functionCalls || functionCalls.length === 0) {
          break;
        }

        const functionResponseParts = [];

        for (const call of functionCalls) {
          let toolResult = { ok: false };

          if (call.name === "record_transaction") {
            const args = call.args || {};
            const txType = args.transactionType === "income" ? "income" : "expense";
            const amountNum = Number(args.amount);
            const category = normalizeCategory(txType, args.category);
            const method = normalizeMethod(args.method);
            const txDate =
              typeof args.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
                ? args.date
                : todayDate;
            const note =
              typeof args.note === "string" && args.note.trim()
                ? args.note.trim()
                : category;

            if (!Number.isFinite(amountNum) || amountNum <= 0) {
              toolResult = {
                ok: false,
                reason: "INVALID_AMOUNT",
                message: "Could not determine a valid positive amount.",
              };
            } else if (!req.user || !services.createTransactionForUser) {
              const proposed = {
                transactionType: txType,
                amount: amountNum,
                category,
                method,
                date: txDate,
                time: nowTime,
                note,
              };
              if (!authRequiredTx) authRequiredTx = proposed;
              previewTransactions.push(proposed);
              toolResult = {
                ok: false,
                reason: "AUTH_REQUIRED",
                proposedTransaction: proposed,
              };
            } else if (!autoSave) {
              const proposed = {
                transactionType: txType,
                amount: amountNum,
                category,
                method,
                date: txDate,
                time: nowTime,
                note,
              };
              previewTransactions.push(proposed);
              toolResult = {
                ok: true,
                status: "PREVIEW_READY",
                transaction: proposed,
              };
            } else {
              const saveResult = await services.createTransactionForUser(req.user.id, {
                amount: amountNum,
                category,
                method,
                date: txDate,
                time: nowTime,
                note,
                transactionType: txType,
              });

              if (saveResult.success) {
                savedTransactions.push(saveResult.transaction);
                if (typeof saveResult.remainingCredits === "number") {
                  lastRemainingCredits = saveResult.remainingCredits;
                }
                toolResult = {
                  ok: true,
                  status: "SAVED",
                  transaction: saveResult.transaction,
                  remainingCredits: saveResult.remainingCredits,
                  budgetAlert: saveResult.budgetAlert || null,
                };
              } else {
                lastTxError = {
                  reason: saveResult.code || "SAVE_FAILED",
                  message: saveResult.message,
                  transaction: {
                    transactionType: txType,
                    amount: amountNum,
                    category,
                    method,
                    date: txDate,
                    time: nowTime,
                    note,
                  },
                };
                toolResult = {
                  ok: false,
                  reason: saveResult.code || "SAVE_FAILED",
                  message: saveResult.message,
                };
              }
            }
          } else if (call.name === "get_financial_summary") {
            if (!req.user || !services.getFinancialSummaryForUser) {
              toolResult = {
                ok: false,
                reason: "AUTH_REQUIRED",
                message: "User is not logged in. Ask the user to log in to view personal financial data.",
              };
            } else {
              const args = call.args || {};
              const summary = await services.getFinancialSummaryForUser(
                req.user.id,
                args.month,
                args.year
              );
              toolResult = {
                ok: true,
                summary,
              };
            }
          } else if (call.name === "search_transactions") {
            if (!req.user || !services.searchTransactionsForUser) {
              toolResult = {
                ok: false,
                reason: "AUTH_REQUIRED",
                message: "User is not logged in. Ask the user to log in to search transactions.",
              };
            } else {
              const args = call.args || {};
              const searchRes = await services.searchTransactionsForUser(req.user.id, args);
              toolResult = {
                ok: true,
                ...searchRes,
              };
            }
          } else if (call.name === "update_transaction") {
            if (!req.user || !services.updateTransactionForUser) {
              toolResult = {
                ok: false,
                reason: "AUTH_REQUIRED",
                message: "User is not logged in. Ask the user to log in to edit transactions.",
              };
            } else {
              const args = call.args || {};
              const updates = {};
              if (args.amount !== undefined) updates.amount = args.amount;
              if (args.transactionType === "income" || args.transactionType === "expense") {
                updates.transactionType = args.transactionType;
              }
              if (args.category) {
                updates.category = normalizeCategory(
                  updates.transactionType || "expense",
                  args.category
                );
              }
              if (args.method) updates.method = normalizeMethod(args.method);
              if (args.date) updates.date = args.date;
              if (args.note !== undefined) updates.note = args.note;

              const updateRes = await services.updateTransactionForUser(
                req.user.id,
                args.transactionId,
                updates
              );

              if (updateRes.success) {
                updatedTransactions.push(updateRes.transaction);
                toolResult = {
                  ok: true,
                  status: "UPDATED",
                  transaction: updateRes.transaction,
                };
              } else {
                toolResult = {
                  ok: false,
                  reason: updateRes.code || "UPDATE_FAILED",
                  message: updateRes.message,
                };
              }
            }
          }

          functionResponseParts.push({
            functionResponse: {
              name: call.name,
              response: toolResult,
            },
          });
        }

        const modelParts =
          response.candidates?.[0]?.content?.parts ||
          functionCalls.map((c) => ({ functionCall: { name: c.name, args: c.args } }));

        conversationContents.push(
          { role: "model", parts: modelParts },
          { role: "user", parts: functionResponseParts }
        );

        try {
          const nextStep = await generateWithFallback(
            {
              contents: conversationContents,
              config: {
                systemInstruction: systemWithContext,
                temperature: 0.4,
                tools,
              },
            },
            modelUsed
          );
          response = nextStep.result;
          finalReply = response.text?.trim() || "";
        } catch (followUpErr) {
          console.error("[Kashly AI Follow-up Error]:", followUpErr);
          break;
        }
      }

      if (savedTransactions.length > 0) {
        actionPayload = {
          type: "transaction_saved",
          transaction: savedTransactions[0],
          transactions: savedTransactions,
          remainingCredits: lastRemainingCredits,
        };
      } else if (updatedTransactions.length > 0) {
        actionPayload = {
          type: "transaction_updated",
          transaction: updatedTransactions[0],
          transactions: updatedTransactions,
        };
      } else if (authRequiredTx) {
        actionPayload = {
          type: "auth_required",
          transaction: authRequiredTx,
          transactions: previewTransactions,
        };
      } else if (previewTransactions.length > 0) {
        actionPayload = {
          type: "transaction_preview",
          transaction: previewTransactions[0],
          transactions: previewTransactions,
        };
      } else if (lastTxError) {
        actionPayload = {
          type: "transaction_error",
          ...lastTxError,
        };
      }

      // Deterministic fallback if model returned empty text after tool execution
      if (!finalReply && actionPayload) {
        if (actionPayload.type === "transaction_saved") {
          const list = actionPayload.transactions || [actionPayload.transaction];
          if (list.length === 1) {
            const tx = list[0];
            finalReply = `✅ **${tx.transactionType === "income" ? "Income" : "Expense"} saved!**\n\n- **Category:** ${tx.category}\n- **Amount:** ৳${tx.amount}\n- **Method:** ${tx.method}\n- **Date:** ${tx.date}`;
          } else {
            const lines = list.map(
              (tx) => `- **${tx.category}** (${tx.note || tx.category}): ৳${tx.amount} (${tx.method})`
            );
            finalReply = `✅ **${list.length} transactions saved!**\n\n${lines.join("\n")}`;
          }
        } else if (actionPayload.type === "transaction_updated") {
          const tx = actionPayload.transaction;
          finalReply = `✅ **Transaction updated!**\n\n- **Category:** ${tx.category}\n- **Amount:** ৳${tx.amount}\n- **Method:** ${tx.method}\n- **Date:** ${tx.date}`;
        } else if (actionPayload.type === "transaction_preview") {
          finalReply = "Please review the transaction details below and click **Confirm & Save**.";
        } else if (actionPayload.type === "auth_required") {
          finalReply = "Please log in to your Kashly account to manage transactions directly from chat.";
        } else if (actionPayload.type === "transaction_error") {
          finalReply = `⚠️ Could not save transaction: ${actionPayload.message}`;
        }
      }

      if (!finalReply) {
        finalReply = "I apologize, but I could not formulate a response. Please try again.";
      }

      return res.status(200).json({
        success: true,
        reply: finalReply,
        ...(actionPayload && { action: actionPayload }),
      });
    } catch (error) {
      console.error("[Kashly AI Controller Error]:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "An unexpected error occurred while processing your request.",
      });
    }
  };

  return { handleChatMessage };
};

// Backwards-compatible default export for standalone usage
const defaultController = createChatController();

module.exports = {
  createChatController,
  handleChatMessage: defaultController.handleChatMessage,
  KASHLY_SYSTEM_INSTRUCTION,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
};
