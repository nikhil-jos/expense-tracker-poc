"use client";

import { useEffect, useState } from "react";
import {
  CATEGORIES,
  CATEGORY_META,
  type Category,
  type Expense,
  type ExpenseDraft,
} from "@/lib/types";
import {
  hasErrors,
  todayISO,
  validateExpense,
  type ExpenseErrors,
} from "@/lib/utils";

interface Props {
  initial?: Expense;
  submitLabel?: string;
  onSubmit: (draft: ExpenseDraft) => void;
  onCancel?: () => void;
}

interface FormState {
  amount: string;
  date: string;
  category: Category;
  description: string;
}

function toFormState(initial?: Expense): FormState {
  return {
    amount: initial ? String(initial.amount) : "",
    date: initial?.date ?? todayISO(),
    category: initial?.category ?? "Food",
    description: initial?.description ?? "",
  };
}

export function ExpenseForm({
  initial,
  submitLabel = "Add expense",
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial));
  const [touched, setTouched] = useState<Record<keyof FormState, boolean>>({
    amount: false,
    date: false,
    category: false,
    description: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    setForm(toFormState(initial));
    setTouched({ amount: false, date: false, category: false, description: false });
    setSubmitAttempted(false);
  }, [initial]);

  const draft: Partial<ExpenseDraft> = {
    amount: form.amount === "" ? undefined : Number(form.amount),
    date: form.date,
    category: form.category,
    description: form.description,
  };
  const errors: ExpenseErrors = validateExpense(draft);

  function showError(field: keyof FormState): string | undefined {
    if (!submitAttempted && !touched[field]) return undefined;
    return errors[field];
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitAttempted(true);
    if (hasErrors(errors)) return;
    onSubmit({
      amount: Number(form.amount),
      date: form.date,
      category: form.category,
      description: form.description.trim(),
    });
    if (!initial) {
      setForm(toFormState());
      setTouched({ amount: false, date: false, category: false, description: false });
      setSubmitAttempted(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Amount" htmlFor="amount" error={showError("amount")}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
              $
            </span>
            <input
              id="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              onBlur={() => setTouched((t) => ({ ...t, amount: true }))}
              className={inputClass(!!showError("amount")) + " pl-7"}
            />
          </div>
        </Field>

        <Field label="Date" htmlFor="date" error={showError("date")}>
          <input
            id="date"
            type="date"
            value={form.date}
            max={todayISO()}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            onBlur={() => setTouched((t) => ({ ...t, date: true }))}
            className={inputClass(!!showError("date"))}
          />
        </Field>
      </div>

      <Field label="Category" htmlFor="category" error={showError("category")}>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CATEGORIES.map((cat) => {
            const selected = form.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setForm((f) => ({ ...f, category: cat }));
                  setTouched((t) => ({ ...t, category: true }));
                }}
                className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-all ${
                  selected
                    ? "border-brand-500 bg-brand-50 text-brand-700 shadow-soft"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
                aria-pressed={selected}
              >
                <span className="text-lg" aria-hidden="true">
                  {CATEGORY_META[cat].emoji}
                </span>
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        error={showError("description")}
        hint={`${form.description.length}/120`}
      >
        <input
          id="description"
          type="text"
          maxLength={120}
          placeholder="What did you spend on?"
          value={form.description}
          onChange={(e) =>
            setForm((f) => ({ ...f, description: e.target.value }))
          }
          onBlur={() => setTouched((t) => ({ ...t, description: true }))}
          className={inputClass(!!showError("description"))}
        />
      </Field>

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function inputClass(hasError: boolean): string {
  return [
    "w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm transition-colors",
    "placeholder:text-slate-400 focus:outline-none focus:ring-2",
    hasError
      ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-brand-400 focus:ring-brand-200",
  ].join(" ");
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        {hint && <span className="text-xs text-slate-400">{hint}</span>}
      </div>
      {children}
      {error && (
        <p className="mt-1 text-xs text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
