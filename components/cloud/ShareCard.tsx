"use client";

import { useMemo, useState } from "react";
import { generateShareToken, mockQrSvg, shareUrl } from "@/lib/cloudExport";

interface Props {
  onCreate: (token: string, expiresInHours: number) => Promise<void>;
}

const EXPIRY_OPTIONS = [
  { value: 1, label: "1 hour" },
  { value: 24, label: "24 hours" },
  { value: 24 * 7, label: "7 days" },
  { value: 0, label: "Never" },
];

export function ShareCard({ onCreate }: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [expiry, setExpiry] = useState(24);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  const url = token ? shareUrl(token) : "";
  const qrSvg = useMemo(() => (token ? mockQrSvg(url) : ""), [token, url]);

  const handleCreate = async () => {
    setCreating(true);
    setCopied(false);
    try {
      const t = generateShareToken();
      await onCreate(t, expiry);
      setToken(t);
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <header className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-700" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
            <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
          </svg>
        </span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Share link & QR</h3>
          <p className="text-xs text-slate-500">Give read-only access to a snapshot of your data.</p>
        </div>
      </header>

      {!token ? (
        <div className="flex flex-1 flex-col">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Link expires</span>
            <select
              value={expiry}
              onChange={(e) => setExpiry(Number(e.target.value))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            >
              {EXPIRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-auto pt-4">
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating}
              className="w-full rounded-md bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-violet-700 disabled:bg-slate-300"
            >
              {creating ? "Generating link…" : "Create share link"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div
              className="shrink-0 rounded-md bg-white p-1 ring-1 ring-slate-200"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
              aria-label="QR code preview"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Shareable URL
              </div>
              <div className="break-all font-mono text-xs text-slate-700">{url}</div>
              <div className="mt-1 text-[11px] text-slate-500">
                {expiry === 0 ? "Never expires" : `Expires in ${EXPIRY_OPTIONS.find((o) => o.value === expiry)?.label}`}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? "✓ Copied!" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={() => setToken(null)}
              className="rounded-md px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
            >
              Revoke link
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            QR is a visual mock — scanning won&apos;t resolve a real URL.
          </p>
        </div>
      )}
    </div>
  );
}
