"use client";

import Link from "next/link";
import { useExpenses } from "@/lib/storage";
import { SummaryCards } from "@/components/SummaryCards";
import { SpendingChart } from "@/components/SpendingChart";
import { CategoryBreakdown } from "@/components/CategoryBreakdown";
import { ExpenseList } from "@/components/ExpenseList";
import { useToast } from "@/lib/toast";
import { useState } from "react";
import { Modal } from "@/components/Modal";
import { ExpenseForm } from "@/components/ExpenseForm";
import type { Expense } from "@/lib/types";
import { ExportDialog } from "@/components/ExportDialog";

export default function DashboardPage() {
  const { expenses, loaded, update, remove } = useExpenses();
  const { show } = useToast();
  const [editing, setEditing] = useState<Expense | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const recent = [...expenses]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Your spending at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            disabled={!loaded}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-soft hover:bg-slate-50 disabled:opacity-50"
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
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export
          </button>
          <Link
            href="/expenses"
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
            New expense
          </Link>
        </div>
      </header>

      {!loaded ? (
        <SkeletonState />
      ) : (
        <div className="space-y-6">
          <SummaryCards expenses={expenses} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SpendingChart expenses={expenses} />
            </div>
            <CategoryBreakdown expenses={expenses} />
          </div>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Recent activity
              </h2>
              <Link
                href="/expenses"
                className="text-xs font-medium text-brand-700 hover:text-brand-800"
              >
                View all →
              </Link>
            </div>
            <ExpenseList
              expenses={recent}
              onEdit={setEditing}
              onDelete={(e) => {
                remove(e.id);
                show("Expense deleted", "success");
              }}
              emptyMessage="Add your first expense to start tracking."
            />
          </section>
        </div>
      )}

      <ExportDialog
        open={exportOpen}
        expenses={expenses}
        onClose={() => setExportOpen(false)}
      />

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
    </div>
  );
}

function SkeletonState() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}
