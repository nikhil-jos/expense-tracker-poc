"use client";

import { CATEGORIES, CATEGORY_META, type Expense } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface Props {
  expenses: Expense[];
}

export function CategoryBreakdown({ expenses }: Props) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = CATEGORIES.map((cat) => {
    const sum = expenses
      .filter((e) => e.category === cat)
      .reduce((s, e) => s + e.amount, 0);
    return {
      category: cat,
      total: sum,
      pct: total > 0 ? (sum / total) * 100 : 0,
    };
  })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
      <h3 className="mb-4 text-sm font-semibold text-slate-900">Breakdown</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">No spending recorded yet.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const meta = CATEGORY_META[r.category];
            return (
              <li key={r.category}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span aria-hidden="true">{meta.emoji}</span>
                    {r.category}
                  </span>
                  <span className="tabular-nums text-slate-900">
                    {formatCurrency(r.total)}
                    <span className="ml-2 text-xs text-slate-400">
                      {r.pct.toFixed(0)}%
                    </span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${r.pct}%`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
