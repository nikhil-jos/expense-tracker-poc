"use client";

import {
  describeDestination,
  relativeTime,
  templateById,
  type HistoryEntry,
} from "@/lib/cloudExport";

interface Props {
  history: HistoryEntry[];
  onClear: () => void;
  onRemove: (id: string) => void;
}

const STATUS_PILL: Record<HistoryEntry["status"], string> = {
  succeeded: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
  queued: "bg-slate-100 text-slate-600 ring-slate-200",
  running: "bg-amber-50 text-amber-700 ring-amber-200",
};

export function HistoryPanel({ history, onClear, onRemove }: Props) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-soft">
      <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Export history</h3>
          <p className="text-xs text-slate-500">
            Most recent {history.length || 0} {history.length === 1 ? "run" : "runs"}.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-slate-500 hover:text-rose-600"
          >
            Clear all
          </button>
        )}
      </header>

      {history.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No exports yet. Run a template above to see it appear here.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {history.map((h) => {
            const tpl = templateById(h.templateId);
            return (
              <li key={h.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-base"
                  aria-hidden="true"
                >
                  {tpl.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-medium text-slate-900">{tpl.name}</span>
                    <span className="text-xs text-slate-500">
                      → {describeDestination(h.destination)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {h.recordCount} {h.recordCount === 1 ? "record" : "records"} ·{" "}
                    {relativeTime(h.createdAt)} ·{" "}
                    {new Date(h.createdAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${STATUS_PILL[h.status]}`}
                >
                  {h.status}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(h.id)}
                  className="rounded-md p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Remove from history"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
