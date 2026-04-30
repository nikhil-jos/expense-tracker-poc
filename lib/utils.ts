import { CATEGORIES, type Category, type Expense, type ExpenseDraft } from "./types";

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function startOfMonthISO(d = new Date()): string {
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface ExpenseErrors {
  amount?: string;
  date?: string;
  category?: string;
  description?: string;
}

export function validateExpense(draft: Partial<ExpenseDraft>): ExpenseErrors {
  const errors: ExpenseErrors = {};

  if (draft.amount === undefined || draft.amount === null || Number.isNaN(draft.amount)) {
    errors.amount = "Amount is required";
  } else if (draft.amount <= 0) {
    errors.amount = "Amount must be greater than 0";
  } else if (draft.amount > 1_000_000) {
    errors.amount = "Amount must be less than 1,000,000";
  }

  if (!draft.date) {
    errors.date = "Date is required";
  } else if (Number.isNaN(new Date(draft.date).getTime())) {
    errors.date = "Invalid date";
  }

  if (!draft.category || !CATEGORIES.includes(draft.category as Category)) {
    errors.category = "Category is required";
  }

  if (!draft.description || draft.description.trim().length === 0) {
    errors.description = "Description is required";
  } else if (draft.description.trim().length > 120) {
    errors.description = "Description must be 120 characters or less";
  }

  return errors;
}

export function hasErrors(errors: ExpenseErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function expensesToCSV(expenses: Expense[]): string {
  const header = ["Date", "Category", "Amount", "Description"];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.amount.toFixed(2),
    e.description,
  ]);
  const escape = (v: string) => {
    if (/[",\n]/.test(v)) {
      return `"${v.replace(/"/g, '""')}"`;
    }
    return v;
  };
  return [header, ...rows]
    .map((row) => row.map((cell) => escape(String(cell))).join(","))
    .join("\n");
}

export function downloadCSV(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
