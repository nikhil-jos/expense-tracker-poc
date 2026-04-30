"use client";

import { useState } from "react";
import { isValidEmail, TEMPLATES, type TemplateId } from "@/lib/cloudExport";

interface Props {
  onSend: (to: string, templateId: TemplateId, message: string) => Promise<void>;
}

export function EmailCard({ onSend }: Props) {
  const [to, setTo] = useState("");
  const [templateId, setTemplateId] = useState<TemplateId>("monthly-summary");
  const [message, setMessage] = useState("Here's your latest expense report from Ledger.");
  const [sending, setSending] = useState(false);

  const valid = isValidEmail(to);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || sending) return;
    setSending(true);
    try {
      await onSend(to.trim(), templateId, message);
      setTo("");
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
    >
      <header className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-10 5L2 7" />
          </svg>
        </span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Email export</h3>
          <p className="text-xs text-slate-500">Send a report straight to any inbox.</p>
        </div>
      </header>

      <div className="flex-1 space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Recipient</span>
          <input
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="finance@company.com"
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Template</span>
          <select
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value as TemplateId)}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
          >
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.icon} {t.name} ({t.format.toUpperCase()})
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Note</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={!valid || sending}
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {sending ? (
          <>
            <Spinner /> Sending…
          </>
        ) : (
          <>Send report</>
        )}
      </button>
      <p className="mt-2 text-[11px] text-slate-400">
        Simulated transport — no email actually leaves your browser.
      </p>
    </form>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}
