"use client";

import { TEMPLATES, templateSummaryLine, type TemplateId } from "@/lib/cloudExport";
import type { Expense } from "@/lib/types";

interface Props {
  expenses: Expense[];
  onRun: (id: TemplateId) => void;
  runningId: TemplateId | null;
}

export function TemplatesGrid({ expenses, onRun, runningId }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {TEMPLATES.map((t) => {
        const running = runningId === t.id;
        return (
          <article
            key={t.id}
            className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white p-4 shadow-soft ring-1 ring-transparent transition hover:shadow-md ${
              running ? "ring-brand-400" : "border-slate-200"
            }`}
          >
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-lg ring-1 ${t.accent}`}>
              <span aria-hidden="true">{t.icon}</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-900">{t.name}</h3>
            <p className="mt-1 line-clamp-3 flex-1 text-xs text-slate-500">{t.description}</p>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-500">{templateSummaryLine(t.id, expenses)}</span>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-slate-600">
                {t.format}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onRun(t.id)}
              disabled={running}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:bg-slate-400"
            >
              {running ? (
                <>
                  <Spinner /> Running…
                </>
              ) : (
                <>Run export</>
              )}
            </button>
          </article>
        );
      })}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}
