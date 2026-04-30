import type { SyncStatus } from "@/lib/cloudExport";

const STYLES: Record<SyncStatus, { dot: string; label: string; text: string }> = {
  connected: { dot: "bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.18)]", label: "Connected", text: "text-emerald-700" },
  connecting: { dot: "bg-amber-400 animate-pulse", label: "Syncing…", text: "text-amber-700" },
  disconnected: { dot: "bg-slate-300", label: "Not connected", text: "text-slate-500" },
  error: { dot: "bg-rose-500", label: "Error", text: "text-rose-700" },
};

export function StatusDot({ status, label }: { status: SyncStatus; label?: string }) {
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${s.text}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {label ?? s.label}
    </span>
  );
}
