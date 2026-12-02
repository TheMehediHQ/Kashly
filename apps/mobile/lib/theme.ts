export const COLORS = {
  bg: "#0A0E0C",
  card: "#121815",
  cardElevated: "#161E1A",
  cardSubtle: "#0E1310",
  cardInner: "#0D110F",
  border: "#26332D",
  borderHover: "#3A4E45",
  primary: "#10B981",
  primaryDark: "#059669",
  secondary: "#2DD4BF",
  danger: "#F43F5E",
  warning: "#F59E0B",
  text: "#FFFFFF",
  textMuted: "#A1A1AA",
  textDim: "#71717A",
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
