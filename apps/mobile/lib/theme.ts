export const COLORS = {
  bg: "#F8FAFC",
  card: "#FFFFFF",
  cardElevated: "#F1F5F9",
  cardSubtle: "#F8FAFC",
  cardInner: "#F1F5F9",
  border: "#E2E8F0",
  borderHover: "#CBD5E1",
  primary: "#059669",
  primaryDark: "#047857",
  secondary: "#10B981",
  danger: "#E11D48",
  warning: "#D97706",
  text: "#0F172A",
  textMuted: "#64748B",
  textDim: "#64748B",
  black: "#000000",
} as const;

export const EXPENSE_CATEGORIES = [
  "Groceries",
  "Dining",
  "Tea",
  "Transport",
  "House Rent",
  "Utilities",
  "Mobile & Internet",
  "Healthcare",
  "Shopping",
  "Education",
  "Family Support",
  "Loan/EMI",
  "Subscriptions",
  "Entertainment",
  "Travel",
  "Personal Care",
  "Clothing",
  "Gadgets",
  "Gifts",
  "Religious/Charity",
  "Savings (10% Income)",
  "Emergency Fund",
  "Investment",
  "Miscellaneous",
];

export const INCOME_CATEGORIES = [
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

export const PAYMENT_METHODS = [
  "Cash",
  "bKash",
  "Nagad",
  "Rocket",
  "Bank",
  "Card",
  "Other",
];

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `৳${safe.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}
