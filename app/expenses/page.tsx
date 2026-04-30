"use client";

import { useMemo, useState } from "react";
import { useExpenses } from "@/lib/storage";
import { useToast } from "@/lib/toast";
import { ExpenseForm } from "@/components/ExpenseForm";
import { ExpenseList } from "@/components/ExpenseList";
import { Modal } from "@/components/Modal";
import {
  applyFilters,
  EMPTY_FILTERS,
  Filters,
  type FilterState,
} from "@/components/Filters";
import { downloadCSV, expensesToCSV, formatCurrency } from "@/lib/utils";
import type { Expense } from "@/lib/types";

export default function ExpensesPage() {
  const { expenses, loaded, add, update, remove } = useExpenses();
  const { show } = useToast();

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Expense | null>(null);
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(
    () => applyFilters(expenses, filters),
    [expenses, filters],
  );

  const filteredTotal = filtered.reduce((s, e) => s + e.amount, 0);

  function handleExport() {
    if (filtered.length === 0) {
      show("Nothing to export", "info");
      return;
    }
    const csv = expensesToCSV(filtered);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCSV(`expenses-${stamp}.csv`, csv);
    show(`Exported ${filtered.length} expenses`, "success");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Expenses
          </h1>
          <p className="text-sm text-slate-500">
            Browse, filter, and manage every transaction.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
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
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="M7 10l5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-brand-700"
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
              aria-hidden="true"
            >
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
            Add expense
          </button>
        </div>
      </header>

      <div className="space-y-4">
        <Filters
          value={filters}
          onChange={setFilters}
          resultCount={filtered.length}
        />

        {filtered.length > 0 && (
          <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-4 py-2 text-sm">
            <span className="text-slate-600">Filtered total</span>
            <span className="font-semibold tabular-nums text-slate-900">
              {formatCurrency(filteredTotal)}
            </span>
          </div>
        )}

        {!loaded ? (
          <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ) : (
          <ExpenseList
            expenses={filtered}
            onEdit={setEditing}
            onDelete={setConfirmDelete}
            emptyMessage={
              expenses.length === 0
                ? "No expenses yet. Add your first one to get started."
                : "No expenses match your filters."
            }
          />
        )}
      </div>

      <Modal
        open={showForm}
        title="Add expense"
        onClose={() => setShowForm(false)}
      >
        <ExpenseForm
          submitLabel="Add expense"
          onSubmit={(draft) => {
            add(draft);
            setShowForm(false);
            show("Expense added", "success");
          }}
          onCancel={() => setShowForm(false)}
        />
      </Modal>

      <Modal
        open={!!editing}
        title="Edit expense"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <ExpenseForm
            initial={editing}
            submitLabel="Save changes"
            onSubmit={(draft) => {
              update(editing.id, draft);
              setEditing(null);
              show("Expense updated", "success");
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal
        open={!!confirmDelete}
        title="Delete expense?"
        onClose={() => setConfirmDelete(null)}
      >
        {confirmDelete && (
          <div>
            <p className="text-sm text-slate-600">
              This will permanently remove{" "}
              <span className="font-medium text-slate-900">
                {confirmDelete.description}
              </span>{" "}
              ({formatCurrency(confirmDelete.amount)}).
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  remove(confirmDelete.id);
                  setConfirmDelete(null);
                  show("Expense deleted", "success");
                }}
                className="rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
