"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ALL_CATEGORIES,
  applyExportFilters,
  defaultFilters,
  runExport,
  summarize,
  suggestedFilename,
  type ExportFormat,
} from "@/lib/export";
import { CATEGORY_META, type Category, type Expense } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useToast } from "@/lib/toast";

interface Props {
  open: boolean;
  expenses: Expense[];
  onClose: () => void;
}

const FORMATS: { value: ExportFormat; label: string; hint: string }[] = [
  { value: "csv", label: "CSV", hint: "Spreadsheet-friendly, opens in Excel or Sheets" },
  { value: "json", label: "JSON", hint: "Structured data with summary metadata" },
  { value: "pdf", label: "PDF", hint: "Formatted report via print dialog" },
];

const PREVIEW_LIMIT = 8;

export function ExportDialog({ open, expenses, onClose }: Props) {
  const { show } = useToast();
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [filters, setFilters] = useState(defaultFilters());
  const [filename, setFilename] = useState(() => suggestedFilename("csv", defaultFilters()));
  const [filenameTouched, setFilenameTouched] = useState(false);
  const [exporting, setExporting] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setFormat("csv");
    setFilters(defaultFilters());
    setFilename(suggestedFilename("csv", defaultFilters()));
    setFilenameTouched(false);
    setExporting(false);
    closeBtnRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !exporting) onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, exporting, onClose]);

  useEffect(() => {
    if (!filenameTouched) {
      setFilename(suggestedFilename(format, filters));
    }
  }, [format, filters, filenameTouched]);

  const filtered = useMemo(
    () => applyExportFilters(expenses, filters),
    [expenses, filters],
  );
  const summary = useMemo(() => summarize(filtered), [filtered]);
  const preview = filtered.slice(0, PREVIEW_LIMIT);
  const hiddenCount = Math.max(0, filtered.length - preview.length);

  const toggleCategory = (cat: Category) => {
    setFilters((prev) => {
      const has = prev.categories.includes(cat);
      const next = has
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat];
      return { ...prev, categories: next };
    });
  };

  const allCategoriesSelected = filters.categories.length === ALL_CATEGORIES.length;

  const dateError = useMemo(() => {
    if (filters.from && filters.to && filters.from > filters.to) {
      return "Start date must be before end date.";
    }
    return null;
  }, [filters.from, filters.to]);

  const canExport =
    !exporting &&
    !dateError &&
    filtered.length > 0 &&
    filters.categories.length > 0 &&
    filename.trim().length > 0;

  const handleExport = async () => {
    if (!canExport) return;
    setExporting(true);
    try {
      const { count } = await runExport(expenses, { ...filters, format, filename });
      show(`Exported ${count} ${count === 1 ? "record" : "records"} as ${format.toUpperCase()}`, "success");
      onClose();
    } catch (err) {
      show(err instanceof Error ? err.message : "Export failed", "error");
    } finally {
      setExporting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !exporting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
    >
      <div
        className="animate-fade-in flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="export-dialog-title" className="text-lg font-semibold text-slate-900">
              Export expenses
            </h2>
            <p className="text-xs text-slate-500">
              Choose a format, refine the dataset, then download.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Format
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {FORMATS.map((f) => {
                const active = format === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFormat(f.value)}
                    className={`rounded-lg border p-3 text-left transition ${
                      active
                        ? "border-brand-500 bg-brand-50 ring-2 ring-brand-200"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                    aria-pressed={active}
                  >
                    <div className="text-sm font-semibold text-slate-900">{f.label}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{f.hint}</div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Date range
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-600">From</span>
                  <input
                    type="date"
                    value={filters.from}
                    max={filters.to || undefined}
                    onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value }))}
                    className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-600">To</span>
                  <input
                    type="date"
                    value={filters.to}
                    min={filters.from || undefined}
                    onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value }))}
                    className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
                  />
                </label>
              </div>
              {dateError && (
                <p className="mt-1.5 text-xs text-rose-600">{dateError}</p>
              )}
              {(filters.from || filters.to) && !dateError && (
                <button
                  type="button"
                  onClick={() => setFilters((p) => ({ ...p, from: "", to: "" }))}
                  className="mt-1.5 text-xs font-medium text-brand-700 hover:text-brand-800"
                >
                  Clear dates
                </button>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Categories
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setFilters((p) => ({
                      ...p,
                      categories: allCategoriesSelected ? [] : ALL_CATEGORIES,
                    }))
                  }
                  className="text-xs font-medium text-brand-700 hover:text-brand-800"
                >
                  {allCategoriesSelected ? "Deselect all" : "Select all"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_CATEGORIES.map((cat) => {
                  const active = filters.categories.includes(cat);
                  const meta = CATEGORY_META[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "border-transparent text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                      style={active ? { backgroundColor: meta.color } : undefined}
                    >
                      <span aria-hidden="true">{meta.emoji}</span>
                      {cat}
                    </button>
                  );
                })}
              </div>
              {filters.categories.length === 0 && (
                <p className="mt-1.5 text-xs text-rose-600">
                  Select at least one category.
                </p>
              )}
            </div>
          </section>

          <section className="mb-6">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Filename
            </h3>
            <input
              type="text"
              value={filename}
              onChange={(e) => {
                setFilenameTouched(true);
                setFilename(e.target.value);
              }}
              className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
              placeholder={`expenses.${format}`}
            />
            <p className="mt-1 text-xs text-slate-500">
              Extension <code className="font-mono">.{format}</code> is added automatically if missing.
            </p>
          </section>

          <section className="mb-2">
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Preview
              </h3>
              <span className="text-xs text-slate-500">
                {summary.count} {summary.count === 1 ? "record" : "records"} ·{" "}
                <span className="font-semibold text-slate-700">
                  {formatCurrency(summary.total)}
                </span>
              </span>
            </div>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              {preview.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-slate-500">
                  No records match the current filters.
                </div>
              ) : (
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Date</th>
                      <th className="px-3 py-2 text-left font-medium">Category</th>
                      <th className="px-3 py-2 text-right font-medium">Amount</th>
                      <th className="px-3 py-2 text-left font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.map((e) => (
                      <tr key={e.id}>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-600">{formatDate(e.date)}</td>
                        <td className="px-3 py-2 text-slate-600">{e.category}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums text-slate-900">
                          {formatCurrency(e.amount)}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          <span className="line-clamp-1">{e.description}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {hiddenCount > 0 && (
                <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
                  + {hiddenCount} more {hiddenCount === 1 ? "record" : "records"} not shown
                </div>
              )}
            </div>
          </section>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-500">
            {summary.count > 0 ? (
              <>
                Exporting <strong className="text-slate-700">{summary.count}</strong>{" "}
                {summary.count === 1 ? "record" : "records"} totaling{" "}
                <strong className="text-slate-700">{formatCurrency(summary.total)}</strong>
              </>
            ) : (
              "Nothing to export with the current filters."
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={exporting}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={!canExport}
              className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              {exporting ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                  </svg>
                  Exporting…
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Export {format.toUpperCase()}
                </>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
