"use client";

import { useState } from "react";
import {
  INTEGRATIONS,
  relativeTime,
  type IntegrationId,
  type IntegrationState,
} from "@/lib/cloudExport";
import { StatusDot } from "./StatusDot";

interface Props {
  integrations: IntegrationState[];
  onConnect: (id: IntegrationId, account: string) => Promise<void>;
  onDisconnect: (id: IntegrationId) => void;
  onSync: (id: IntegrationId) => Promise<void>;
}

export function IntegrationsPanel({ integrations, onConnect, onDisconnect, onSync }: Props) {
  const [working, setWorking] = useState<IntegrationId | null>(null);

  const handleConnect = async (id: IntegrationId) => {
    const meta = INTEGRATIONS.find((m) => m.id === id);
    if (!meta) return;
    const account = prompt(
      `Connect to ${meta.name}\n\nThis is a simulated OAuth flow. Enter the account name to use:`,
      "you@example.com",
    );
    if (!account) return;
    setWorking(id);
    try {
      await onConnect(id, account);
    } finally {
      setWorking(null);
    }
  };

  const handleSync = async (id: IntegrationId) => {
    setWorking(id);
    try {
      await onSync(id);
    } finally {
      setWorking(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {INTEGRATIONS.map((meta) => {
        const state = integrations.find((s) => s.id === meta.id) ?? {
          id: meta.id,
          status: "disconnected" as const,
        };
        const busy = working === meta.id || state.status === "connecting";
        const connected = state.status === "connected";
        return (
          <article
            key={meta.id}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-soft"
          >
            <div className="flex items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl"
                style={{ backgroundColor: `${meta.brandColor}15`, color: meta.brandColor }}
                aria-hidden="true"
              >
                {meta.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-slate-900">{meta.name}</h3>
                  <StatusDot status={state.status} />
                </div>
                <p className="text-xs text-slate-500">{meta.tagline}</p>
                {connected && state.account && (
                  <p className="mt-1 truncate text-xs text-slate-600">
                    <span className="text-slate-400">as</span> {state.account}
                  </p>
                )}
                {connected && state.lastSyncAt && (
                  <p className="text-[11px] text-slate-400">
                    Last sync {relativeTime(state.lastSyncAt)}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              {connected ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleSync(meta.id)}
                    disabled={busy}
                    className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {busy ? "Syncing…" : "Sync now"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDisconnect(meta.id)}
                    disabled={busy}
                    className="rounded-md px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Disconnect
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleConnect(meta.id)}
                  disabled={busy}
                  className="flex-1 rounded-md px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50"
                  style={{ backgroundColor: meta.brandColor }}
                >
                  {busy ? "Connecting…" : "Connect"}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
