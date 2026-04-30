"use client";

import { CATEGORY_META, type Category, type Expense } from "@/lib/types";
import { formatCurrency, monthKey } from "@/lib/utils";

interface Props {
  expenses: Expense[];
}

export function SummaryCards({ expenses }: Props) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const thisMonth = monthKey(new Date().toISOString());
  const monthTotal = expenses
    .filter((e) => monthKey(e.date) === thisMonth)
    .reduce((s, e) => s + e.amount, 0);

  const byCategory = new Map<Category, number>();
  for (const e of expenses) {
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  }
  const top = Array.from(byCategory.entries()).sort(
    (a, b) => b[1] - a[1],
  )[0];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Card label="Total spending" value={formatCurrency(total)} accent="brand">
        <span className="text-xs text-slate-500">
          {expenses.length} {expenses.length === 1 ? "expense" : "expenses"} tracked
        </span>
      </Card>
      <Card
        label="This month"
        value={formatCurrency(monthTotal)}
        accent="emerald"
      >
        <span className="text-xs text-slate-500">
          {new Date().toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </span>
      </Card>
      <Card
        label="Top category"
        value={top ? top[0] : "—"}
        accent="amber"
      >
        <span className="text-xs text-slate-500">
          {top
            ? `${formatCurrency(top[1])} ${CATEGORY_META[top[0]].emoji}`
            : "Add an expense to see"}
        </span>
      </Card>
    </div>
  );
}

const ACCENTS: Record<string, string> = {
  brand: "from-brand-500/10 to-brand-500/0 text-brand-700",
  emerald: "from-emerald-500/10 to-emerald-500/0 text-emerald-700",
  amber: "from-amber-500/10 to-amber-500/0 text-amber-700",
};

function Card({
  label,
  value,
  accent,
  children,
}: {
  label: string;
  value: string;
  accent: keyof typeof ACCENTS;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
      <div
        className={`absolute inset-x-0 top-0 h-16 bg-gradient-to-b ${ACCENTS[accent]}`}
        aria-hidden="true"
      />
      <div className="relative">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
          {value}
        </p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}
