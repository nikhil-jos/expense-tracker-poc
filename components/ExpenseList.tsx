"use client";

import { CATEGORY_META, type Expense } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Props {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  emptyMessage?: string;
}

export function ExpenseList({
  expenses,
  onEdit,
  onDelete,
  emptyMessage = "No expenses yet. Add your first one to get started.",
}: Props) {
  if (expenses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/50 p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 10h18" />
          </svg>
        </div>
        <p className="text-sm text-slate-500">{emptyMessage}</p>
      </div>
    );
  }

  const grouped = groupByDate(expenses);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-soft">
      <ul className="divide-y divide-slate-100">
        {grouped.map(({ date, items, total }) => (
          <li key={date}>
            <div className="flex items-baseline justify-between bg-slate-50/60 px-4 py-2 text-xs">
              <span className="font-medium uppercase tracking-wide text-slate-500">
                {formatDate(date)}
              </span>
              <span className="font-semibold text-slate-700">
                {formatCurrency(total)}
              </span>
            </div>
            <ul className="divide-y divide-slate-100">
              {items.map((expense) => (
                <Row
                  key={expense.id}
                  expense={expense}
                  onEdit={() => onEdit(expense)}
                  onDelete={() => onDelete(expense)}
                />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({
  expense,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const meta = CATEGORY_META[expense.category];
  return (
    <li className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50">
      <span
        className="flex h-9 w-9 items-center justify-center rounded-full text-base"
        style={{ backgroundColor: `${meta.color}1a`, color: meta.color }}
        aria-hidden="true"
      >
        {meta.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">
          {expense.description}
        </p>
        <p className="text-xs text-slate-500">{expense.category}</p>
      </div>
      <div className="text-right text-sm font-semibold text-slate-900 tabular-nums">
        {formatCurrency(expense.amount)}
      </div>
      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 sm:opacity-100">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${expense.description}`}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${expense.description}`}
          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <path d="M19 6 18 20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          </svg>
        </button>
      </div>
    </li>
  );
}

interface Group {
  date: string;
  items: Expense[];
  total: number;
}

function groupByDate(expenses: Expense[]): Group[] {
  const sorted = [...expenses].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return b.createdAt - a.createdAt;
  });
  const map = new Map<string, Group>();
  for (const e of sorted) {
    const g = map.get(e.date) ?? { date: e.date, items: [], total: 0 };
    g.items.push(e);
    g.total += e.amount;
    map.set(e.date, g);
  }
  return Array.from(map.values());
}
