const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});
dotenv.config({
  path: path.resolve(__dirname, ".env"),
});
const express = require("express");
const app = express();
app.set("trust proxy", 1);
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cookieParser = require("cookie-parser");
const { verifyToken: verifyClerkToken, createClerkClient } = require("@clerk/backend");
const { Webhook } = require("svix");
const port = process.env.PORT || 5000;

let _clerkClient = null;
const getClerkClient = () => {
  if (!_clerkClient) {
    _clerkClient = createClerkClient({
      secretKey: process.env.CLERK_SECRET_KEY,
    });
  }
  return _clerkClient;
};

// Short-TTL in-memory cache for clerkId -> MongoDB appUser to avoid
// repeating usersData.findOne on every parallel API request.
const USER_CACHE_TTL_MS = 30 * 1000;
const userCache = new Map();

const getCachedUser = (clerkId) => {
  const entry = userCache.get(clerkId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    userCache.delete(clerkId);
    return null;
  }
  return entry.appUser;
};

const setCachedUser = (clerkId, appUser) => {
  if (!clerkId || !appUser) return;
  if (userCache.size > 500) {
    const oldestKey = userCache.keys().next().value;
    if (oldestKey) userCache.delete(oldestKey);
  }
  userCache.set(clerkId, {
    appUser,
    expiresAt: Date.now() + USER_CACHE_TTL_MS,
  });
};

const invalidateUserCache = (clerkId) => {
  if (clerkId) userCache.delete(clerkId);
};

app.use(cookieParser());
app.use(express.json());
const allowedOrigins = ["http://localhost:3000"];
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

const createChatRoutes = require("./routes/chat.routes");

const resolveClerkAppUser = async (token) => {
  const payload = await verifyClerkToken(token, {
    secretKey: process.env.CLERK_SECRET_KEY,
  });

  const cached = getCachedUser(payload.sub);
  if (cached) {
    return { payload, appUser: cached };
  }

  const My_Finance_db = client.db("My_Finance");
  let appUser = await My_Finance_db
    .collection("usersData")
    .findOne({ clerkId: payload.sub });

  // If found by clerkId but user has no real data, check for old user with same email to merge
  if (appUser && !appUser.credits && appUser.credits !== 0) {
    const clerkUser = await getClerkClient().users.getUser(payload.sub);
    const email = clerkUser.emailAddresses?.[0]?.emailAddress;

    const oldUser = await My_Finance_db
      .collection("usersData")
      .findOne({ email, clerkId: { $exists: false } });

    if (oldUser) {
      await My_Finance_db.collection("transactions").updateMany(
        { userId: oldUser._id.toString() },
        { $set: { userId: appUser._id.toString() } }
      );
      await My_Finance_db.collection("budgets").updateMany(
        { userId: oldUser._id.toString() },
        { $set: { userId: appUser._id.toString() } }
      );
      await My_Finance_db.collection("usersData").updateOne(
        { _id: appUser._id },
        {
          $set: {
            credits: oldUser.credits || 1000,
            role: oldUser.role || "user",
            isTransactionAllowed: oldUser.isTransactionAllowed ?? true,
            fullName: oldUser.fullName || appUser.fullName,
            photoURL: oldUser.photoURL || appUser.photoURL,
          },
        }
      );
      await My_Finance_db.collection("usersData").deleteOne({ _id: oldUser._id });
      appUser = await My_Finance_db
        .collection("usersData")
        .findOne({ _id: appUser._id });
    }
  }

  // If not found by clerkId, try linking by email to existing user
  if (!appUser) {
    const clerkUser = await getClerkClient().users.getUser(payload.sub);
    const email = clerkUser.emailAddresses?.[0]?.emailAddress;

    const existingUser = await My_Finance_db
      .collection("usersData")
      .findOne({ email });

    if (existingUser) {
      await My_Finance_db.collection("usersData").updateOne(
        { _id: existingUser._id },
        {
          $set: {
            clerkId: payload.sub,
            isVerified: true,
            ...(clerkUser.imageUrl && { photoURL: clerkUser.imageUrl }),
          },
        }
      );
      appUser = await My_Finance_db
        .collection("usersData")
        .findOne({ _id: existingUser._id });
    } else {
      const fullName =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        email;

      const result = await My_Finance_db.collection("usersData").insertOne({
        clerkId: payload.sub,
        fullName,
        email,
        role: "user",
        isVerified: true,
        isTransactionAllowed: true,
        credits: 1000,
        photoURL: clerkUser.imageUrl || "",
        createdAt: new Date(),
      });

      await My_Finance_db.collection("notifications").insertOne({
        userId: result.insertedId.toString(),
        type: "success",
        title: "Welcome to Kashly! 🎉",
        message: "Your account is ready. You have 1000 credits to start tracking your finances. Enjoy!",
        read: false,
        createdAt: new Date(),
      });

      appUser = await My_Finance_db
        .collection("usersData")
        .findOne({ _id: result.insertedId });
    }
  }

  if (appUser) {
    setCachedUser(payload.sub, appUser);
  }

  return { payload, appUser };
};

const verifyToken = async (req, res, next) => {
  let token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    token = req.cookies?.__session;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "You are not logged in. Please login first.",
    });
  }

  try {
    const { payload, appUser } = await resolveClerkAppUser(token);
    req.auth = { userId: payload.sub };
    req.user = { id: appUser._id.toString(), ...appUser };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const optionalVerifyToken = async (req, res, next) => {
  let token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    token = req.cookies?.__session;
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const { payload, appUser } = await resolveClerkAppUser(token);
    req.auth = { userId: payload.sub };
    req.user = { id: appUser._id.toString(), ...appUser };
  } catch {
    req.user = null;
  }
  return next();
};

const uri = process.env.MONGODB_URI;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const My_Finance = client.db("My_Finance");
    const usersCollection = My_Finance.collection("usersData");
    const transactionsCollection = My_Finance.collection("transactions");
    const budgetsCollection = My_Finance.collection("budgets");
    const notificationsCollection = My_Finance.collection("notifications");
    const incomeGoalsCollection = My_Finance.collection("incomeGoals");

    // Ensure indexes exist (fire-and-forget on cold start)
    Promise.all([
      usersCollection.createIndex({ clerkId: 1 }, { unique: true, sparse: true }),
      transactionsCollection.createIndex({ userId: 1, createdAt: -1 }),
      transactionsCollection.createIndex({ userId: 1, date: 1 }),
      budgetsCollection.createIndex({ userId: 1, month: 1, year: 1 }),
      incomeGoalsCollection.createIndex({ userId: 1, month: 1, year: 1 }),
      notificationsCollection.createIndex({ userId: 1, createdAt: -1 }),
    ]).catch(() => {});

    // Helper: create notification
    const createNotification = async (userId, type, title, message) => {
      await notificationsCollection.insertOne({
        userId,
        type,
        title,
        message,
        read: false,
        createdAt: new Date(),
      });
    };
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();

    // ─── Clerk Webhook: sync users to MongoDB (raw body for Svix verification) ───
    app.post(
      "/api/webhooks/clerk",
      express.raw({ type: "application/json" }),
      async (req, res) => {
        const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

        if (!WEBHOOK_SECRET) {
          return res.status(500).json({ message: "Webhook secret not configured" });
        }

        const svix_id = req.headers["svix-id"];
        const svix_timestamp = req.headers["svix-timestamp"];
        const svix_signature = req.headers["svix-signature"];

        if (!svix_id || !svix_timestamp || !svix_signature) {
          return res.status(400).json({ message: "Missing Svix headers" });
        }

        let evt;
        try {
          const wh = new Webhook(WEBHOOK_SECRET);
          evt = wh.verify(req.body, {
            "svix-id": svix_id,
            "svix-timestamp": svix_timestamp,
            "svix-signature": svix_signature,
          });
        } catch (err) {
          return res.status(400).json({ message: "Invalid webhook signature" });
        }

        const { type, data } = evt;

      if (type === "user.created") {
        const { id, email_addresses, first_name, last_name, image_url } = data;
        const email = email_addresses?.[0]?.email_address;
        const fullName = [first_name, last_name].filter(Boolean).join(" ") || email;

        const existing = await usersCollection.findOne({ clerkId: id });
        if (!existing) {
          const result = await usersCollection.insertOne({
            clerkId: id,
            fullName,
            email,
            role: "user",
            isVerified: true,
            isTransactionAllowed: true,
            credits: 1000,
            photoURL: image_url || "",
            createdAt: new Date(),
          });

          await createNotification(
            result.insertedId.toString(),
            "success",
            "Welcome to Kashly! 🎉",
            `Your account is ready. You have 1000 credits to start tracking your finances. Enjoy!`
          );
        }
      }

      if (type === "user.updated") {
        const { id, first_name, last_name, email_addresses, image_url } = data;
        const fullName = [first_name, last_name].filter(Boolean).join(" ");
        const email = email_addresses?.[0]?.email_address;

        const updateFields = {};
        if (fullName) updateFields.fullName = fullName;
        if (email) updateFields.email = email;
        if (image_url !== undefined) updateFields.photoURL = image_url;

        if (Object.keys(updateFields).length > 0) {
          await usersCollection.updateOne(
            { clerkId: id },
            { $set: updateFields }
          );
        }
      }

      if (type === "user.deleted") {
        const { id } = data;
        const user = await usersCollection.findOne({ clerkId: id });
        if (user) {
          const userIdStr = user._id.toString();
          await transactionsCollection.deleteMany({ userId: userIdStr });
          await budgetsCollection.deleteMany({ userId: userIdStr });
          await usersCollection.deleteOne({ clerkId: id });
        }
      }

      res.status(200).json({ received: true });
    });

    // ─── Get current user (by Clerk ID) ───
    app.get("/api/me", verifyToken, async (req, res) => {
      try {
        const clerkUserId = req.auth.userId;

        const user = await usersCollection.findOne(
          { clerkId: clerkUserId },
          { projection: { password: 0 } },
        );

        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({
          message: "User data fetched",
          user: {
            id: user._id,
            clerkId: user.clerkId,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            credits: user.credits,
            photoURL: user.photoURL,
            isTransactionAllowed: user.isTransactionAllowed ?? true,
            createdAt: user.createdAt,
          },
        });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // Update User Profile
    app.put("/api/me", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { fullName, photoURL } = req.body;

        if (!fullName || fullName.trim() === "") {
          return res.status(400).json({ message: "Full name is required" });
        }

        // First check if user exists
        const existingUser = await usersCollection.findOne({ _id: new ObjectId(userId) });
        if (!existingUser) {
          return res.status(404).json({ message: "User not found" });
        }

        // Update the user
        await usersCollection.updateOne(
          { _id: new ObjectId(userId) },
          {
            $set: {
              fullName: fullName.trim(),
              ...(photoURL && { photoURL }),
            },
          }
        );

        // Fetch the updated user
        const updatedUser = await usersCollection.findOne(
          { _id: new ObjectId(userId) },
          { projection: { password: 0 } }
        );
        invalidateUserCache(req.auth?.userId);

        res.json({
          message: "Profile updated successfully",
          user: {
            id: updatedUser._id,
            fullName: updatedUser.fullName,
            email: updatedUser.email,
            role: updatedUser.role,
            photoURL: updatedUser.photoURL,
            credits: updatedUser.credits,
          },
        });
      } catch (error) {
        console.error("Profile update error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });

    // Delete current user account & all associated data (Play Store compliant)
    app.delete("/api/account", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const clerkId = req.auth?.userId;
        const { confirmation } = req.body || {};

        if (confirmation !== "DELETE") {
          return res.status(400).json({
            success: false,
            message: 'Please send { "confirmation": "DELETE" } to permanently delete your account.',
          });
        }

        await Promise.all([
          transactionsCollection.deleteMany({ userId }),
          budgetsCollection.deleteMany({ userId }),
          incomeGoalsCollection.deleteMany({ userId }),
          notificationsCollection.deleteMany({ userId }),
          usersCollection.deleteOne({ _id: new ObjectId(userId) }),
        ]);

        if (clerkId && process.env.CLERK_SECRET_KEY) {
          try {
            const { createClerkClient } = require("@clerk/backend");
            const clerkClient = createClerkClient({
              secretKey: process.env.CLERK_SECRET_KEY,
            });
            await clerkClient.users.deleteUser(clerkId);
          } catch (clerkErr) {
            // If user was already deleted in Clerk, continue cleanly
            console.warn("Clerk user delete warning:", clerkErr?.message || clerkErr);
          }
        }

        return res.json({
          success: true,
          message: "Your account and all associated financial data have been permanently deleted.",
        });
      } catch (error) {
        console.error("Account deletion error:", error);
        return res.status(500).json({
          success: false,
          message: "Failed to delete account",
          error: error.message,
        });
      }
    });

    app.get("/api/summary", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { month, year } = req.query;

        // Helper: compute monthly summary in a single aggregation
        const getSummaryForUser = async (uid, month, year) => {
          let dateMatch = {};
          if (month && year) {
            const regex = new RegExp(`^${year}-${String(month).padStart(2, "0")}-`);
            dateMatch = { date: { $regex: regex } };
          } else if (year && !month) {
            const regex = new RegExp(`^${year}`);
            dateMatch = { date: { $regex: regex } };
          } else {
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
            dateMatch = { createdAt: { $gte: startOfMonth, $lte: endOfMonth } };
          }

          const agg = await transactionsCollection
            .aggregate([
              { $match: { userId: uid, ...dateMatch } },
              {
                $group: {
                  _id: null,
                  thisMonthIncome: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "income"] }, "$amount", 0] },
                  },
                  thisMonthExpense: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "expense"] }, "$amount", 0] },
                  },
                  incomeTransactions: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "income"] }, 1, 0] },
                  },
                  expenseTransactions: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "expense"] }, 1, 0] },
                  },
                },
              },
            ])
            .toArray();

          return {
            thisMonthIncome: agg[0]?.thisMonthIncome || 0,
            thisMonthExpense: agg[0]?.thisMonthExpense || 0,
            incomeTransactions: agg[0]?.incomeTransactions || 0,
            expenseTransactions: agg[0]?.expenseTransactions || 0,
          };
        };

        const summaryData = await getSummaryForUser(userId, month, year);

        res.json({
          success: true,
          data: summaryData,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // Combined dashboard endpoint (1 round-trip instead of 3)
    app.get("/api/dashboard", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

        const [summaryAgg, balanceAgg, recentTransactions] = await Promise.all([
          transactionsCollection
            .aggregate([
              {
                $match: {
                  userId,
                  createdAt: { $gte: startOfMonth, $lte: endOfMonth },
                },
              },
              {
                $group: {
                  _id: null,
                  thisMonthIncome: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "income"] }, "$amount", 0] },
                  },
                  thisMonthExpense: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "expense"] }, "$amount", 0] },
                  },
                  incomeTransactions: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "income"] }, 1, 0] },
                  },
                  expenseTransactions: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "expense"] }, 1, 0] },
                  },
                },
              },
            ])
            .toArray(),
          transactionsCollection
            .aggregate([
              { $match: { userId } },
              {
                $group: {
                  _id: null,
                  income: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "income"] }, "$amount", 0] },
                  },
                  expense: {
                    $sum: { $cond: [{ $eq: ["$transactionType", "expense"] }, "$amount", 0] },
                  },
                },
              },
            ])
            .toArray(),
          transactionsCollection
            .find({ userId })
            .sort({ createdAt: -1 })
            .limit(5)
            .toArray(),
        ]);

        const balance = (balanceAgg[0]?.income || 0) - (balanceAgg[0]?.expense || 0);

        res.json({
          success: true,
          data: {
            summary: {
              thisMonthIncome: summaryAgg[0]?.thisMonthIncome || 0,
              thisMonthExpense: summaryAgg[0]?.thisMonthExpense || 0,
              incomeTransactions: summaryAgg[0]?.incomeTransactions || 0,
              expenseTransactions: summaryAgg[0]?.expenseTransactions || 0,
            },
            balance,
            recentTransactions,
          },
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    app.get("/api/balance", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;

        const result = await transactionsCollection
          .aggregate([
            {
              $match: {
                userId,
              },
            },

            {
              $group: {
                _id: null,

                income: {
                  $sum: {
                    $cond: [
                      { $eq: ["$transactionType", "income"] },
                      "$amount",
                      0,
                    ],
                  },
                },

                expense: {
                  $sum: {
                    $cond: [
                      { $eq: ["$transactionType", "expense"] },
                      "$amount",
                      0,
                    ],
                  },
                },
              },
            },
          ])
          .toArray();

        const income = result[0]?.income || 0;
        const expense = result[0]?.expense || 0;
        const balance = income - expense;

        res.status(200).send({
          success: true,
          balance,
        });
      } catch (error) {
        res.status(500).send({
          success: false,
          message: "Server Error",
        });
      }
    });

    // Analytics endpoint (used by Web Dashboard & Mobile App charts)
    const getAnalyticsForUser = async (userId, monthParam, yearParam, trendMonths = 6) => {
      const now = new Date();
      const targetMonth = Number(monthParam) || now.getMonth() + 1;
      const targetYear = Number(yearParam) || now.getFullYear();
      const monthCount = Math.min(Math.max(Number(trendMonths) || 6, 1), 12);

      const monthPrefix = `${targetYear}-${String(targetMonth).padStart(2, "0")}-`;
      const monthDateRegex = new RegExp(`^${monthPrefix}`);

      const [categoryRows, methodRows, monthTotalsRows] = await Promise.all([
        transactionsCollection
          .aggregate([
            {
              $match: {
                userId,
                transactionType: "expense",
                date: { $regex: monthDateRegex },
              },
            },
            {
              $group: {
                _id: "$category",
                amount: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
            { $sort: { amount: -1 } },
          ])
          .toArray(),
        transactionsCollection
          .aggregate([
            {
              $match: {
                userId,
                transactionType: "expense",
                date: { $regex: monthDateRegex },
              },
            },
            {
              $group: {
                _id: "$method",
                amount: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
            { $sort: { amount: -1 } },
          ])
          .toArray(),
        transactionsCollection
          .aggregate([
            {
              $match: {
                userId,
                date: { $regex: monthDateRegex },
              },
            },
            {
              $group: {
                _id: "$transactionType",
                total: { $sum: "$amount" },
              },
            },
          ])
          .toArray(),
      ]);

      const income = monthTotalsRows.find((r) => r._id === "income")?.total || 0;
      const expense = monthTotalsRows.find((r) => r._id === "expense")?.total || 0;
      const net = income - expense;
      const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

      const categoryBreakdown = categoryRows.map((row) => ({
        category: row._id || "Miscellaneous",
        amount: row.amount,
        count: row.count,
        percentage: expense > 0 ? Number(((row.amount / expense) * 100).toFixed(1)) : 0,
      }));

      const paymentMethods = methodRows.map((row) => ({
        method: row._id || "Cash",
        amount: row.amount,
        count: row.count,
      }));

      // Build chronological monthly trend ending at targetMonth/targetYear
      const trendSlots = [];
      for (let i = monthCount - 1; i >= 0; i--) {
        const d = new Date(targetYear, targetMonth - 1 - i, 1);
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        trendSlots.push({
          year: y,
          month: m,
          key: `${y}-${String(m).padStart(2, "0")}`,
          label: d.toLocaleString("en-US", { month: "short" }),
        });
      }

      const trendRegex = new RegExp(`^(${trendSlots.map((s) => s.key).join("|")})-`);
      const trendAgg = await transactionsCollection
        .aggregate([
          {
            $match: {
              userId,
              date: { $regex: trendRegex },
            },
          },
          {
            $group: {
              _id: {
                ym: { $substrBytes: ["$date", 0, 7] },
                type: "$transactionType",
              },
              total: { $sum: "$amount" },
            },
          },
        ])
        .toArray();

      const trendMap = {};
      for (const row of trendAgg) {
        const ym = row._id?.ym;
        const t = row._id?.type;
        if (!ym || !t) continue;
        if (!trendMap[ym]) trendMap[ym] = { income: 0, expense: 0 };
        trendMap[ym][t] = row.total;
      }

      const monthlyTrend = trendSlots.map((slot) => ({
        year: slot.year,
        month: slot.month,
        label: slot.label,
        income: trendMap[slot.key]?.income || 0,
        expense: trendMap[slot.key]?.expense || 0,
      }));

      return {
        period: { month: targetMonth, year: targetYear },
        totals: { income, expense, net, savingsRate },
        categoryBreakdown,
        paymentMethods,
        monthlyTrend,
      };
    };

    app.get("/api/analytics", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { month, year, months } = req.query;
        const data = await getAnalyticsForUser(userId, month, year, months);
        return res.json({ success: true, data });
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    app.get("/api/transactions", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { type, month, year, search, category, method } = req.query;

        const allowedTypes = ["income", "expense"];
        if (type && type !== "all" && !allowedTypes.includes(type)) {
          return res.status(400).json({
            success: false,
            message: "Invalid type filter",
          });
        }

        let query = { userId };

        if (type && type !== "all") {
          query.transactionType = type;
        }

        if (category && category !== "all") {
          query.category = category;
        }

        if (method && method !== "all") {
          query.method = method;
        }

        // Add month/year filtering based on date field (YYYY-MM-DD format)
        if (month && year) {
          const regex = new RegExp(
            `^${year}-${String(month).padStart(2, "0")}-`
          );
          query.date = { $regex: regex };
        } else if (year && !month) {
          // Filter by year only
          const regex = new RegExp(`^${year}`);
          query.date = { $regex: regex };
        } else if (month && !year) {
          // If month provided without year, use current year
          const currentYear = new Date().getFullYear();
          const regex = new RegExp(
            `^${currentYear}-${String(month).padStart(2, "0")}-`
          );
          query.date = { $regex: regex };
        }

        // Search across category, note, method, and numeric amount
        if (search && typeof search === "string" && search.trim()) {
          const trimmed = search.trim();
          const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const searchRegex = new RegExp(escaped, "i");
          const orConditions = [
            { category: { $regex: searchRegex } },
            { note: { $regex: searchRegex } },
            { method: { $regex: searchRegex } },
          ];
          const numericQuery = Number(trimmed);
          if (Number.isFinite(numericQuery) && numericQuery > 0) {
            orConditions.push({ amount: numericQuery });
          }
          query.$or = orConditions;
        }

        const pageNum = parseInt(req.query.page) || 1;
        const limitNum = parseInt(req.query.limit) || 20;
        const skip = (pageNum - 1) * limitNum;

        const [data, totalCount] = await Promise.all([
          transactionsCollection
            .find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .toArray(),
          transactionsCollection.countDocuments(query),
        ]);

        res.json({
          success: true,
          total: totalCount,
          hasMore: totalCount > skip + limitNum,
          data,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    app.get("/api/admin/users", verifyToken, async (req, res) => {
      try {
        const user = await usersCollection.findOne({
          _id: new ObjectId(req.user.id),
        });

        if (!user || user.role !== "admin") {
          return res
            .status(403)
            .json({ message: "Access denied. Admins only." });
        }

        const users = await usersCollection.find().sort({ _id: -1 }).toArray();

        res.status(200).json({ users });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    const createTransactionForUser = async (userId, payload) => {
      const {
        amount,
        category,
        method,
        date,
        time,
        note,
        attachment,
        transactionType,
      } = payload;

      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !transactionType) {
        return {
          success: false,
          status: 400,
          code: "INVALID_INPUT",
          message: "Valid positive amount and transactionType are required",
        };
      }

      const allowedTypes = ["income", "expense"];
      if (!allowedTypes.includes(transactionType)) {
        return {
          success: false,
          status: 400,
          code: "INVALID_TYPE",
          message: "Invalid transaction type",
        };
      }

      const user = await usersCollection.findOne({
        _id: new ObjectId(userId),
      });

      if (!user) {
        return {
          success: false,
          status: 404,
          code: "USER_NOT_FOUND",
          message: "User not found",
        };
      }

      if (!user.isTransactionAllowed) {
        return {
          success: false,
          status: 403,
          code: "TRANSACTION_DISABLED",
          message: "Transaction is disabled for your account.",
        };
      }

      if (user.credits < 1) {
        return {
          success: false,
          status: 403,
          code: "NO_CREDITS",
          message:
            "No credits left. Please contact admin to add more credits to your account.",
        };
      }

      const txDate =
        date || new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().split("T")[0];
      const txTime =
        time ||
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
          timeZone: "Asia/Dhaka",
        });

      const newTransaction = {
        userId,
        amount: numericAmount,
        category: category || "Others",
        method: method || "Cash",
        date: txDate,
        time: txTime,
        note: note || "",
        attachment,
        transactionType,
        createdAt: new Date(),
      };

      const result = await transactionsCollection.insertOne(newTransaction);

      if (!result.insertedId) {
        return {
          success: false,
          status: 500,
          code: "INSERT_FAILED",
          message: "Failed to add transaction",
        };
      }

      const updateResult = await usersCollection.findOneAndUpdate(
        { _id: new ObjectId(userId) },
        { $inc: { credits: -1 } },
        { returnDocument: "after" }
      );

      const newCredits = updateResult?.credits ?? 0;
      let budgetAlert = null;

      // Notify when credits running low
      if (newCredits === 50) {
        await createNotification(
          userId,
          "warning",
          "Credits Running Low",
          `You have only ${newCredits} credits left. Contact admin to recharge.`
        );
      } else if (newCredits === 10) {
        await createNotification(
          userId,
          "critical",
          "Credits Almost Empty",
          `Only ${newCredits} credits remaining! Contact admin immediately.`
        );
      }

      // Budget exceed check for expenses
      if (transactionType === "expense") {
        const now = new Date();
        const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(txDate) ? txDate.split("-") : null;
        const month = parsedDate ? Number(parsedDate[1]) : now.getMonth() + 1;
        const year = parsedDate ? Number(parsedDate[0]) : now.getFullYear();
        const dateRegex = new RegExp(`^${year}-${String(month).padStart(2, "0")}-`);

        const budget = await budgetsCollection.findOne({
          userId,
          category: newTransaction.category,
          month,
          year,
        });

        if (budget) {
          const spent = await transactionsCollection
            .aggregate([
              {
                $match: {
                  userId,
                  transactionType: "expense",
                  category: newTransaction.category,
                  date: { $regex: dateRegex },
                },
              },
              { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
            .toArray();

          const totalSpent = spent[0]?.total || 0;

          if (totalSpent > budget.limit) {
            budgetAlert = `Exceeded "${newTransaction.category}" budget (৳${totalSpent} / ৳${budget.limit})`;
            await createNotification(
              userId,
              "critical",
              "Budget Exceeded! 🚨",
              `You've exceeded your "${newTransaction.category}" budget. Spent: ৳${totalSpent} / Limit: ৳${budget.limit}`
            );
          } else if (totalSpent >= budget.limit * 0.8) {
            budgetAlert = `Used 80%+ of "${newTransaction.category}" budget (৳${totalSpent} / ৳${budget.limit})`;
            await createNotification(
              userId,
              "warning",
              "Budget Warning ⚠️",
              `You've used 80%+ of "${newTransaction.category}" budget. Spent: ৳${totalSpent} / Limit: ৳${budget.limit}`
            );
          }
        }
      }

      // Check income goal achievement for income transactions
      if (transactionType === "income") {
        const now = new Date();
        const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(txDate) ? txDate.split("-") : null;
        const currentMonth = parsedDate ? Number(parsedDate[1]) : now.getMonth() + 1;
        const currentYear = parsedDate ? Number(parsedDate[0]) : now.getFullYear();
        const dateRegex = new RegExp(
          `^${currentYear}-${String(currentMonth).padStart(2, "0")}-`
        );

        const incomeGoal = await incomeGoalsCollection.findOne({
          userId,
          month: currentMonth,
          year: currentYear,
        });

        if (incomeGoal) {
          const totalEarned = await transactionsCollection
            .aggregate([
              {
                $match: {
                  userId,
                  transactionType: "income",
                  date: { $regex: dateRegex },
                },
              },
              { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
            .toArray();

          const earned = totalEarned[0]?.total || 0;

          if (earned >= incomeGoal.goalAmount) {
            await createNotification(
              userId,
              "success",
              "Income Goal Achieved! 🎉",
              `Congratulations! You've reached your income goal of ৳${incomeGoal.goalAmount}. Earned: ৳${earned}`
            );
          } else if (earned >= incomeGoal.goalAmount * 0.8) {
            await createNotification(
              userId,
              "info",
              "Almost There! 💪",
              `You've earned 80%+ of your income goal. Earned: ৳${earned} / Goal: ৳${incomeGoal.goalAmount}`
            );
          }
        }
      }

      return {
        success: true,
        status: 201,
        transaction: { _id: result.insertedId.toString(), ...newTransaction },
        remainingCredits: newCredits,
        budgetAlert,
      };
    };

    const getFinancialSummaryForUser = async (userId, monthParam, yearParam) => {
      const [balanceAgg, analytics, userDoc] = await Promise.all([
        transactionsCollection
          .aggregate([
            { $match: { userId } },
            {
              $group: {
                _id: null,
                income: {
                  $sum: { $cond: [{ $eq: ["$transactionType", "income"] }, "$amount", 0] },
                },
                expense: {
                  $sum: { $cond: [{ $eq: ["$transactionType", "expense"] }, "$amount", 0] },
                },
              },
            },
          ])
          .toArray(),
        getAnalyticsForUser(userId, monthParam, yearParam, 3),
        usersCollection.findOne({ _id: new ObjectId(userId) }, { projection: { credits: 1 } }),
      ]);

      const totalBalance = (balanceAgg[0]?.income || 0) - (balanceAgg[0]?.expense || 0);
      const budgets = await budgetsCollection
        .find({
          userId,
          month: analytics.period.month,
          year: analytics.period.year,
        })
        .toArray();

      return {
        totalBalance,
        credits: userDoc?.credits ?? 0,
        period: analytics.period,
        monthlyTotals: analytics.totals,
        topExpenseCategories: analytics.categoryBreakdown.slice(0, 5),
        allExpenseCategories: analytics.categoryBreakdown,
        budgets: budgets.map((b) => ({
          category: b.category,
          limit: b.limit,
        })),
      };
    };

    const searchTransactionsForUser = async (userId, filters = {}) => {
      const {
        date,
        startDate,
        endDate,
        month,
        year,
        category,
        categories,
        transactionType,
        search,
        limit,
      } = filters;

      const query = { userId };

      if (transactionType === "income" || transactionType === "expense") {
        query.transactionType = transactionType;
      }

      if (Array.isArray(categories) && categories.length > 0) {
        query.category = { $in: categories };
      } else if (typeof category === "string" && category.trim()) {
        query.category = category.trim();
      }

      if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        query.date = date;
      } else if (
        typeof startDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(startDate) &&
        typeof endDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ) {
        query.date = { $gte: startDate, $lte: endDate };
      } else if (month && year) {
        const regex = new RegExp(`^${year}-${String(month).padStart(2, "0")}-`);
        query.date = { $regex: regex };
      } else if (year) {
        const regex = new RegExp(`^${year}-`);
        query.date = { $regex: regex };
      } else if (month) {
        const currentYear = new Date().getFullYear();
        const regex = new RegExp(`^${currentYear}-${String(month).padStart(2, "0")}-`);
        query.date = { $regex: regex };
      }

      if (typeof search === "string" && search.trim()) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const searchRegex = new RegExp(escaped, "i");
        query.$or = [
          { category: { $regex: searchRegex } },
          { note: { $regex: searchRegex } },
          { method: { $regex: searchRegex } },
        ];
      }

      const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 50);
      const items = await transactionsCollection
        .find(query)
        .sort({ date: -1, createdAt: -1 })
        .limit(limitNum)
        .toArray();

      const totalAmount = items.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

      return {
        count: items.length,
        totalAmount,
        transactions: items.map((tx) => ({
          _id: tx._id.toString(),
          transactionType: tx.transactionType,
          amount: tx.amount,
          category: tx.category,
          method: tx.method,
          date: tx.date,
          time: tx.time,
          note: tx.note,
        })),
      };
    };

    const updateTransactionForUser = async (userId, txId, updates = {}) => {
      if (!ObjectId.isValid(txId)) {
        return { success: false, code: "INVALID_ID", message: "Invalid transaction ID." };
      }

      const existing = await transactionsCollection.findOne({
        _id: new ObjectId(txId),
        userId,
      });

      if (!existing) {
        return { success: false, code: "NOT_FOUND", message: "Transaction not found." };
      }

      const setFields = { updatedAt: new Date() };

      if (updates.amount !== undefined) {
        const amt = Number(updates.amount);
        if (!Number.isFinite(amt) || amt <= 0) {
          return { success: false, code: "INVALID_AMOUNT", message: "Amount must be a positive number." };
        }
        setFields.amount = amt;
      }
      if (updates.transactionType === "income" || updates.transactionType === "expense") {
        setFields.transactionType = updates.transactionType;
      }
      if (typeof updates.category === "string" && updates.category.trim()) {
        setFields.category = updates.category.trim();
      }
      if (typeof updates.method === "string" && updates.method.trim()) {
        setFields.method = updates.method.trim();
      }
      if (typeof updates.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(updates.date)) {
        setFields.date = updates.date;
      }
      if (typeof updates.note === "string") {
        setFields.note = updates.note.trim();
      }

      await transactionsCollection.updateOne(
        { _id: new ObjectId(txId), userId },
        { $set: setFields }
      );

      const updated = await transactionsCollection.findOne({
        _id: new ObjectId(txId),
        userId,
      });

      return {
        success: true,
        transaction: {
          _id: updated._id.toString(),
          transactionType: updated.transactionType,
          amount: updated.amount,
          category: updated.category,
          method: updated.method,
          date: updated.date,
          time: updated.time,
          note: updated.note,
        },
      };
    };

    // AI Chatbot route (supports guest Q&A + authenticated transaction saving & insights)
    app.use(
      "/api",
      createChatRoutes(optionalVerifyToken, {
        createTransactionForUser,
        getFinancialSummaryForUser,
        searchTransactionsForUser,
        updateTransactionForUser,
      })
    );

    app.post("/api/transactions", verifyToken, async (req, res) => {
      try {
        const result = await createTransactionForUser(req.user.id, req.body);

        if (!result.success) {
          return res.status(result.status || 400).json({
            success: false,
            message: result.message,
          });
        }

        return res.status(201).json({
          success: true,
          message: "Transaction added successfully.",
          data: result.transaction,
          remainingCredits: result.remainingCredits,
        });
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    app.patch(
      "/api/admin/users/:id/transaction-status",
      verifyToken,
      async (req, res) => {
        try {
          const user = await usersCollection.findOne({
            _id: new ObjectId(req.user.id),
          });

          if (!user || user.role !== "admin") {
            return res
              .status(403)
              .json({ message: "Access denied. Admins only." });
          }

          const { id } = req.params;
          const { isTransactionAllowed } = req.body;

          if (!ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user ID" });
          }

          const result = await usersCollection.updateOne(
            { _id: new ObjectId(id) },
            { $set: { isTransactionAllowed } },
          );

          if (result.modifiedCount === 1) {
            await createNotification(
              id,
              isTransactionAllowed ? "success" : "warning",
              isTransactionAllowed ? "Transactions Enabled" : "Transactions Disabled",
              isTransactionAllowed
                ? "Admin has enabled transactions on your account."
                : "Admin has disabled transactions on your account. Contact admin for details."
            );

            return res.json({
              success: true,
              message: "Transaction status updated successfully",
            });
          }

          res.status(404).json({ message: "User not found" });
        } catch (error) {
          res.status(500).json({ message: "Server error" });
        }
      },
    );

    app.patch("/api/admin/users/:id/credits", verifyToken, async (req, res) => {
      try {
        const requester = await usersCollection.findOne({
          _id: new ObjectId(req.user.id),
        });

        if (!requester || requester.role !== "admin") {
          return res
            .status(403)
            .json({ message: "Access denied. Admins only." });
        }

        const { id } = req.params;
        const { credits } = req.body;

        const creditsToAdd = Math.round(Number(credits));

        if (!id || isNaN(creditsToAdd) || creditsToAdd <= 0) {
          return res
            .status(400)
            .json({ message: "Invalid ID or credit amount must be greater than 0" });
        }

        const userId = new ObjectId(id);

        const updateResult = await usersCollection.updateOne(
          { _id: userId },
          { $inc: { credits: creditsToAdd } },
        );

        if (updateResult.matchedCount === 0) {
          return res.status(404).json({ message: "User not found" });
        }

        const updatedUser = await usersCollection.findOne({ _id: userId });

        await createNotification(
          id,
          "success",
          "Credits Added",
          `Admin added ${creditsToAdd} credits to your account. Balance: ${updatedUser.credits}`
        );

        res.status(200).json({
          success: true,
          message: "Credits updated successfully",
          credits: updatedUser.credits,
        });
      } catch (error) {
        res.status(500).json({ message: "Failed to update credits" });
      }
    });

    // ─── Admin: Update user role ───
    app.patch("/api/admin/users/:id/role", verifyToken, async (req, res) => {
      try {
        const requester = await usersCollection.findOne({
          _id: new ObjectId(req.user.id),
        });

        if (!requester || requester.role !== "admin") {
          return res.status(403).json({ message: "Access denied. Admins only." });
        }

        const { id } = req.params;
        const { role } = req.body;

        if (!["admin", "user"].includes(role)) {
          return res.status(400).json({ message: "Role must be 'admin' or 'user'" });
        }

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid user ID" });
        }

        const result = await usersCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: { role } }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "User not found" });
        }

        await createNotification(
          id,
          role === "admin" ? "success" : "info",
          role === "admin" ? "Promoted to Admin" : "Role Updated",
          role === "admin"
            ? "You have been promoted to admin. You now have full access."
            : "Your role has been updated to user."
        );

        res.json({ success: true, message: `Role updated to ${role}` });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // ─── Admin: Delete user + their data ───
    app.delete("/api/admin/users/:id", verifyToken, async (req, res) => {
      try {
        const requester = await usersCollection.findOne({
          _id: new ObjectId(req.user.id),
        });

        if (!requester || requester.role !== "admin") {
          return res.status(403).json({ message: "Access denied. Admins only." });
        }

        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid user ID" });
        }

        const targetUser = await usersCollection.findOne({ _id: new ObjectId(id) });
        if (!targetUser) {
          return res.status(404).json({ message: "User not found" });
        }

        if (targetUser._id.toString() === requester._id.toString()) {
          return res.status(400).json({ message: "Admin cannot delete themselves" });
        }

        const userObjId = new ObjectId(id);

        await transactionsCollection.deleteMany({ userId: id });
        await budgetsCollection.deleteMany({ userId: id });
        await usersCollection.deleteOne({ _id: userObjId });

        res.json({
          success: true,
          message: `User "${targetUser.fullName}" and all their data deleted`,
        });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // ─── Notifications: Get user notifications ───
    app.get("/api/notifications", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;

        // Monthly summary: auto-generate on first visit of new month
        const now = new Date();
        const currentMonth = now.getMonth(); // 0-indexed
        const currentYear = now.getFullYear();
        const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const prevMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        const prevMonthName = new Date(prevMonthYear, prevMonth).toLocaleString("default", { month: "long" });

        const summaryKey = `monthly-summary-${prevMonthYear}-${prevMonth}`;
        const alreadySent = await notificationsCollection.findOne({
          userId,
          type: "info",
          title: { $regex: /^Monthly Summary/ },
          message: { $regex: new RegExp(prevMonthName) },
        });

        if (!alreadySent) {
          const monthStr = `${prevMonthYear}-${String(prevMonth + 1).padStart(2, "0")}`;
          const dateRegex = new RegExp(`^${monthStr}-`);

          const income = await transactionsCollection.aggregate([
            { $match: { userId, transactionType: "income", date: { $regex: dateRegex } } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
          ]).toArray();

          const expense = await transactionsCollection.aggregate([
            { $match: { userId, transactionType: "expense", date: { $regex: dateRegex } } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
          ]).toArray();

          const totalIncome = income[0]?.total || 0;
          const incomeCount = income[0]?.count || 0;
          const totalExpense = expense[0]?.total || 0;
          const expenseCount = expense[0]?.count || 0;
          const net = totalIncome - totalExpense;

          if (incomeCount > 0 || expenseCount > 0) {
            await createNotification(
              userId,
              "info",
              `Monthly Summary — ${prevMonthName} ${prevMonthYear}`,
              `Income: ৳${totalIncome} (${incomeCount} txns) | Expense: ৳${totalExpense} (${expenseCount} txns) | Net: ৳${net}`
            );
          }
        }

        const notifications = await notificationsCollection
          .find({ userId })
          .sort({ createdAt: -1 })
          .limit(20)
          .toArray();

        const unreadCount = await notificationsCollection.countDocuments({
          userId,
          read: false,
        });

        res.json({ success: true, notifications, unreadCount });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // ─── Notifications: Mark as read ───
    app.patch("/api/notifications/read", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { ids } = req.body;

        if (ids && ids.length > 0) {
          await notificationsCollection.updateMany(
            { _id: { $in: ids.map((id) => new ObjectId(id)) }, userId },
            { $set: { read: true } }
          );
        } else {
          await notificationsCollection.updateMany(
            { userId, read: false },
            { $set: { read: true } }
          );
        }

        res.json({ success: true, message: "Notifications marked as read" });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // ─── Notifications: Delete notification ───
    app.delete("/api/notifications/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid notification ID" });
        }

        await notificationsCollection.deleteOne({
          _id: new ObjectId(id),
          userId,
        });

        res.json({ success: true, message: "Notification deleted" });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    app.put("/api/transactions/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;
        const {
          amount,
          category,
          method,
          date,
          time,
          note,
          attachment,
        } = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid transaction ID",
          });
        }

        if (!amount) {
          return res.status(400).json({
            success: false,
            message: "Amount is required",
          });
        }

        const updateTransaction = {
          amount: Number(amount),
          category: category || "Others",
          method: method || "Cash",
          date,
          time,
          note,
          attachment,
          updatedAt: new Date(),
        };

        const result = await transactionsCollection.updateOne(
          {
            _id: new ObjectId(id),
            userId,
          },
          { $set: updateTransaction },
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({
            success: false,
            message: "Transaction not found",
          });
        }

        if (result.matchedCount === 1) {
          return res.json({
            success: true,
            message: "Transaction updated successfully",
          });
        }

        return res.status(500).json({
          success: false,
          message: "Failed to update transaction",
        });
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    app.delete("/api/transactions/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;

        const result = await transactionsCollection.deleteOne({
          _id: new ObjectId(id),
          userId,
        });

        if (result.deletedCount === 1) {
          return res.json({
            success: true,
            message: "Transaction deleted successfully",
          });
        }

        return res.status(404).json({
          success: false,
          message: "Transaction not found",
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // ==================== BUDGET ENDPOINTS ====================

    // POST: Create a new budget
    app.post("/api/budgets", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { category, limit, month, year, note } = req.body;

        if (!category || !limit || !month || !year) {
          return res.status(400).json({
            success: false,
            message: "Category, limit, month, and year are required",
          });
        }

        const normalizedCategory = category.trim();
        const monthNum = Number(month);
        const yearNum = Number(year);

        const existingBudget = await budgetsCollection.findOne({
          userId,
          category: normalizedCategory,
          month: monthNum,
          year: yearNum,
        });

        if (existingBudget) {
          return res.status(409).json({
            success: false,
            message: "Budget already exists",
          });
        }

        const newBudget = {
          userId,
          category: normalizedCategory,
          limit: Number(limit),
          month: monthNum,
          year: yearNum,
          note: typeof note === "string" ? note.trim() : "",
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const result = await budgetsCollection.insertOne(newBudget);

        if (result.insertedId) {
          return res.status(201).json({
            success: true,
            message: "Budget created successfully",
            budget: { _id: result.insertedId, ...newBudget },
          });
        }

        return res.status(500).json({
          success: false,
          message: "Failed to create budget",
        });
      } catch (error) {
        if (error?.code === 11000) {
          return res.status(409).json({
            success: false,
            message: "Budget already exists",
          });
        }

        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // GET: Fetch all budgets for current month
    app.get("/api/budgets", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const now = new Date();
        const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
        const year = req.query.year ? Number(req.query.year) : now.getFullYear();

        const budgets = await budgetsCollection
          .find({
            userId,
            month,
            year,
          })
          .toArray();

        // Enhance budgets with actual spent amount
        const enhancedBudgets = await Promise.all(
          budgets.map(async (budget) => {
            const dateRegex = new RegExp(
              `^${year}-${String(month).padStart(2, "0")}-`
            );
            
            const spent = await transactionsCollection
              .aggregate([
                {
                  $match: {
                    userId,
                    transactionType: "expense",
                    category: budget.category,
                    date: { $regex: dateRegex },
                  },
                },
                {
                  $group: {
                    _id: null,
                    total: { $sum: "$amount" },
                  },
                },
              ])
              .toArray();

            return {
              ...budget,
              spent: spent.length > 0 ? spent[0].total : 0,
            };
          })
        );

        res.json({
          success: true,
          data: enhancedBudgets,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // GET: Fetch all budgets (history) for user
    app.get("/api/budgets/history/all", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;

        const pageNum = parseInt(req.query.page) || 1;
        const limitNum = parseInt(req.query.limit) || 20;
        const skip = (pageNum - 1) * limitNum;

        const filter = { userId };
        const totalCount = await budgetsCollection.countDocuments(filter);

        const budgets = await budgetsCollection
          .find(filter)
          .sort({ year: -1, month: -1 })
          .skip(skip)
          .limit(limitNum)
          .toArray();

        // Enhance budgets with actual spent amount
        const enhancedBudgets = await Promise.all(
          budgets.map(async (budget) => {
            const dateRegex = new RegExp(
              `^${budget.year}-${String(budget.month).padStart(2, "0")}-`
            );
            
            const spent = await transactionsCollection
              .aggregate([
                {
                  $match: {
                    userId,
                    transactionType: "expense",
                    category: budget.category,
                    date: { $regex: dateRegex },
                  },
                },
                {
                  $group: {
                    _id: null,
                    total: { $sum: "$amount" },
                  },
                },
              ])
              .toArray();

            return {
              ...budget,
              spent: spent.length > 0 ? spent[0].total : 0,
            };
          })
        );

        res.json({
          success: true,
          total: totalCount,
          hasMore: totalCount > skip + limitNum,
          data: enhancedBudgets,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // PUT: Update a budget
    app.put("/api/budgets/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;
        const { category, limit, month, year, note } = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid budget ID",
          });
        }

        if (!limit) {
          return res.status(400).json({
            success: false,
            message: "Limit is required",
          });
        }

        const budgetObjectId = new ObjectId(id);
        const existingBudget = await budgetsCollection.findOne({
          _id: budgetObjectId,
          userId,
        });

        if (!existingBudget) {
          return res.status(404).json({
            success: false,
            message: "Budget not found",
          });
        }

        const normalizedCategory =
          typeof category === "string" && category.trim()
            ? category.trim()
            : existingBudget.category;
        const monthNum = month ? Number(month) : existingBudget.month;
        const yearNum = year ? Number(year) : existingBudget.year;

        const duplicateBudget = await budgetsCollection.findOne({
          userId,
          category: normalizedCategory,
          month: monthNum,
          year: yearNum,
          _id: { $ne: budgetObjectId },
        });

        if (duplicateBudget) {
          return res.status(409).json({
            success: false,
            message: "Budget already exists",
          });
        }

        const updateBudget = {
          category: normalizedCategory,
          limit: Number(limit),
          month: monthNum,
          year: yearNum,
          note: typeof note === "string" ? note.trim() : undefined,
          updatedAt: new Date(),
        };

        // Remove undefined values
        Object.keys(updateBudget).forEach(
          (key) => updateBudget[key] === undefined && delete updateBudget[key]
        );

        const result = await budgetsCollection.updateOne(
          {
            _id: budgetObjectId,
            userId,
          },
          { $set: updateBudget }
        );

        if (result.matchedCount === 1) {
          return res.json({
            success: true,
            message: "Budget updated successfully",
          });
        }

        return res.status(500).json({
          success: false,
          message: "Failed to update budget",
        });
      } catch (error) {
        if (error?.code === 11000) {
          return res.status(409).json({
            success: false,
            message: "Budget already exists",
          });
        }

        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // DELETE: Delete a budget
    app.delete("/api/budgets/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid budget ID",
          });
        }

        const result = await budgetsCollection.deleteOne({
          _id: new ObjectId(id),
          userId,
        });

        if (result.deletedCount === 1) {
          return res.json({
            success: true,
            message: "Budget deleted successfully",
          });
        }

        return res.status(404).json({
          success: false,
          message: "Budget not found",
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // ===== INCOME GOALS =====

    // POST: Create income goal
    app.post("/api/income-goals", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { goalAmount, month, year, note } = req.body;

        if (!goalAmount || !month || !year) {
          return res.status(400).json({
            success: false,
            message: "Goal amount, month, and year are required",
          });
        }

        const monthNum = Number(month);
        const yearNum = Number(year);

        const existingGoal = await incomeGoalsCollection.findOne({
          userId,
          month: monthNum,
          year: yearNum,
        });

        if (existingGoal) {
          return res.status(409).json({
            success: false,
            message: "Income goal already exists for this month",
          });
        }

        const newGoal = {
          userId,
          goalAmount: Number(goalAmount),
          month: monthNum,
          year: yearNum,
          note: typeof note === "string" ? note.trim() : "",
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const result = await incomeGoalsCollection.insertOne(newGoal);

        if (result.insertedId) {
          return res.status(201).json({
            success: true,
            message: "Income goal created successfully",
            data: { _id: result.insertedId, ...newGoal },
          });
        }

        return res.status(500).json({
          success: false,
          message: "Failed to create income goal",
        });
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // GET: Fetch income goal for current month (with earned amount)
    app.get("/api/income-goals", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const now = new Date();
        const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
        const year = req.query.year ? Number(req.query.year) : now.getFullYear();

        const goal = await incomeGoalsCollection.findOne({
          userId,
          month,
          year,
        });

        if (!goal) {
          return res.json({
            success: true,
            data: null,
          });
        }

        const dateRegex = new RegExp(
          `^${year}-${String(month).padStart(2, "0")}-`
        );

        const earned = await transactionsCollection
          .aggregate([
            {
              $match: {
                userId,
                transactionType: "income",
                date: { $regex: dateRegex },
              },
            },
            {
              $group: {
                _id: null,
                total: { $sum: "$amount" },
              },
            },
          ])
          .toArray();

        res.json({
          success: true,
          data: {
            ...goal,
            earned: earned.length > 0 ? earned[0].total : 0,
          },
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // GET: Fetch all income goals history (paginated)
    app.get("/api/income-goals/history/all", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const total = await incomeGoalsCollection.countDocuments({ userId });

        const goals = await incomeGoalsCollection
          .find({ userId })
          .sort({ year: -1, month: -1 })
          .skip(skip)
          .limit(limit)
          .toArray();

        const enhancedGoals = await Promise.all(
          goals.map(async (goal) => {
            const dateRegex = new RegExp(
              `^${goal.year}-${String(goal.month).padStart(2, "0")}-`
            );

            const earned = await transactionsCollection
              .aggregate([
                {
                  $match: {
                    userId,
                    transactionType: "income",
                    date: { $regex: dateRegex },
                  },
                },
                {
                  $group: {
                    _id: null,
                    total: { $sum: "$amount" },
                  },
                },
              ])
              .toArray();

            return {
              ...goal,
              earned: earned.length > 0 ? earned[0].total : 0,
            };
          })
        );

        res.json({
          success: true,
          data: enhancedGoals,
          page,
          hasMore: skip + limit < total,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // PUT: Update income goal
    app.put("/api/income-goals/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;
        const { goalAmount, month, year, note } = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid income goal ID",
          });
        }

        if (!goalAmount) {
          return res.status(400).json({
            success: false,
            message: "Goal amount is required",
          });
        }

        const goalObjectId = new ObjectId(id);
        const existingGoal = await incomeGoalsCollection.findOne({
          _id: goalObjectId,
          userId,
        });

        if (!existingGoal) {
          return res.status(404).json({
            success: false,
            message: "Income goal not found",
          });
        }

        const monthNum = month ? Number(month) : existingGoal.month;
        const yearNum = year ? Number(year) : existingGoal.year;

        const duplicateGoal = await incomeGoalsCollection.findOne({
          userId,
          month: monthNum,
          year: yearNum,
          _id: { $ne: goalObjectId },
        });

        if (duplicateGoal) {
          return res.status(409).json({
            success: false,
            message: "Income goal already exists for this month",
          });
        }

        const updateGoal = {
          goalAmount: Number(goalAmount),
          month: monthNum,
          year: yearNum,
          note: typeof note === "string" ? note.trim() : undefined,
          updatedAt: new Date(),
        };

        Object.keys(updateGoal).forEach(
          (key) => updateGoal[key] === undefined && delete updateGoal[key]
        );

        const result = await incomeGoalsCollection.updateOne(
          { _id: goalObjectId, userId },
          { $set: updateGoal }
        );

        if (result.matchedCount === 1) {
          return res.json({
            success: true,
            message: "Income goal updated successfully",
          });
        }

        return res.status(500).json({
          success: false,
          message: "Failed to update income goal",
        });
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

    // DELETE: Delete income goal
    app.delete("/api/income-goals/:id", verifyToken, async (req, res) => {
      try {
        const userId = req.user.id;
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid income goal ID",
          });
        }

        const result = await incomeGoalsCollection.deleteOne({
          _id: new ObjectId(id),
          userId,
        });

        if (result.deletedCount === 1) {
          return res.json({
            success: true,
            message: "Income goal deleted successfully",
          });
        }

        return res.status(404).json({
          success: false,
          message: "Income goal not found",
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: error.message,
        });
      }
    });

  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("My_Finance_Server is running");
});

module.exports = app;  // Vercel serverless এর জন্য

// শুধু লোকালি রান করার জন্য listen করুন, Vercel-এ না
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`My_Finance Server running on port ${port}`);
  });
}
