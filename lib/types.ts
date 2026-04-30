export const CATEGORIES = [
  "Food",
  "Transportation",
  "Entertainment",
  "Shopping",
  "Bills",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Expense {
  id: string;
  date: string;
  amount: number;
  category: Category;
  description: string;
  createdAt: number;
}

export type ExpenseDraft = Omit<Expense, "id" | "createdAt">;

export const CATEGORY_META: Record<Category, { color: string; emoji: string }> = {
  Food: { color: "#f97316", emoji: "🍔" },
  Transportation: { color: "#0ea5e9", emoji: "🚇" },
  Entertainment: { color: "#a855f7", emoji: "🎬" },
  Shopping: { color: "#ec4899", emoji: "🛍️" },
  Bills: { color: "#ef4444", emoji: "📄" },
  Other: { color: "#64748b", emoji: "✨" },
};
