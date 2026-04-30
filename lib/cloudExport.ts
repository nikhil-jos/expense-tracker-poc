"use client";

import { useCallback, useEffect, useState } from "react";
import { CATEGORIES, type Category, type Expense } from "./types";
import { formatCurrency } from "./utils";

// =============================================================================
// Types
// =============================================================================

export type IntegrationId =
  | "google-sheets"
  | "dropbox"
  | "onedrive"
  | "notion"
  | "slack"
  | "airtable";

export type SyncStatus = "disconnected" | "connecting" | "connected" | "error";

export interface IntegrationState {
  id: IntegrationId;
  status: SyncStatus;
  account?: string;
  lastSyncAt?: number;
}

export type TemplateId = "tax-report" | "monthly-summary" | "category-analysis" | "raw-export";

export interface ExportTemplate {
  id: TemplateId;
  name: string;
  description: string;
  format: "csv" | "json" | "pdf" | "xlsx";
  icon: string;
  accent: string;
}

export type Destination =
  | { kind: "download" }
  | { kind: "email"; to: string }
  | { kind: "integration"; id: IntegrationId }
  | { kind: "share"; token: string };

export interface HistoryEntry {
  id: string;
  templateId: TemplateId;
  destination: Destination;
  recordCount: number;
  createdAt: number;
  status: "succeeded" | "failed" | "queued" | "running";
  shareToken?: string;
}

export type ScheduleCadence = "daily" | "weekly" | "monthly";

export interface ScheduleEntry {
  id: string;
  templateId: TemplateId;
  cadence: ScheduleCadence;
  destination: Destination;
  enabled: boolean;
  createdAt: number;
  nextRunAt: number;
}

// =============================================================================
// Constants
// =============================================================================

export const TEMPLATES: ExportTemplate[] = [
  {
    id: "tax-report",
    name: "Tax Report",
    description: "Year-to-date expenses grouped by deductible category, ready for filing.",
    format: "pdf",
    icon: "📑",
    accent: "from-amber-100 to-amber-50 text-amber-700 ring-amber-200",
  },
  {
    id: "monthly-summary",
    name: "Monthly Summary",
    description: "Last 30 days with totals, top categories, and trend indicators.",
    format: "pdf",
    icon: "📊",
    accent: "from-sky-100 to-sky-50 text-sky-700 ring-sky-200",
  },
  {
    id: "category-analysis",
    name: "Category Analysis",
    description: "Deep breakdown per category with average spend and frequency.",
    format: "xlsx",
    icon: "🧮",
    accent: "from-violet-100 to-violet-50 text-violet-700 ring-violet-200",
  },
  {
    id: "raw-export",
    name: "Raw Export",
    description: "Full dataset, unfiltered, for archival or downstream pipelines.",
    format: "json",
    icon: "📦",
    accent: "from-slate-100 to-slate-50 text-slate-700 ring-slate-200",
  },
];

export const INTEGRATIONS: {
  id: IntegrationId;
  name: string;
  tagline: string;
  icon: string;
  brandColor: string;
}[] = [
  { id: "google-sheets", name: "Google Sheets", tagline: "Live spreadsheet sync", icon: "📗", brandColor: "#0f9d58" },
  { id: "dropbox", name: "Dropbox", tagline: "Folder backup", icon: "📦", brandColor: "#0061ff" },
  { id: "onedrive", name: "OneDrive", tagline: "Microsoft 365 sync", icon: "☁️", brandColor: "#0078d4" },
  { id: "notion", name: "Notion", tagline: "Database mirror", icon: "📓", brandColor: "#0f172a" },
  { id: "slack", name: "Slack", tagline: "Channel reports", icon: "💬", brandColor: "#611f69" },
  { id: "airtable", name: "Airtable", tagline: "Base sync", icon: "🗂️", brandColor: "#fcb400" },
];

const HISTORY_KEY = "expense-tracker:cloud-export:history";
const SCHEDULE_KEY = "expense-tracker:cloud-export:schedules";
const INTEGRATIONS_KEY = "expense-tracker:cloud-export:integrations";

const HISTORY_LIMIT = 25;

// =============================================================================
// LocalStorage-backed stores
// =============================================================================

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function uid(prefix = ""): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return prefix + crypto.randomUUID().slice(0, 8);
  }
  return prefix + Math.random().toString(36).slice(2, 10);
}

// =============================================================================
// Hooks
// =============================================================================

export function useExportHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setHistory(readJson<HistoryEntry[]>(HISTORY_KEY, []));
    setLoaded(true);
  }, []);

  const persist = useCallback((next: HistoryEntry[]) => {
    setHistory(next);
    writeJson(HISTORY_KEY, next);
  }, []);

  const append = useCallback(
    (entry: HistoryEntry) => {
      const next = [entry, ...history].slice(0, HISTORY_LIMIT);
      persist(next);
    },
    [history, persist],
  );

  const update = useCallback(
    (id: string, patch: Partial<HistoryEntry>) => {
      persist(history.map((h) => (h.id === id ? { ...h, ...patch } : h)));
    },
    [history, persist],
  );

  const remove = useCallback(
    (id: string) => {
      persist(history.filter((h) => h.id !== id));
    },
    [history, persist],
  );

  const clear = useCallback(() => persist([]), [persist]);

  return { history, loaded, append, update, remove, clear };
}

export function useSchedules() {
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSchedules(readJson<ScheduleEntry[]>(SCHEDULE_KEY, []));
    setLoaded(true);
  }, []);

  const persist = useCallback((next: ScheduleEntry[]) => {
    setSchedules(next);
    writeJson(SCHEDULE_KEY, next);
  }, []);

  const add = useCallback(
    (entry: Omit<ScheduleEntry, "id" | "createdAt" | "nextRunAt">) => {
      const item: ScheduleEntry = {
        ...entry,
        id: uid("sch_"),
        createdAt: Date.now(),
        nextRunAt: computeNextRun(entry.cadence, Date.now()),
      };
      persist([item, ...schedules]);
      return item;
    },
    [schedules, persist],
  );

  const toggle = useCallback(
    (id: string) => {
      persist(schedules.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
    },
    [schedules, persist],
  );

  const remove = useCallback(
    (id: string) => persist(schedules.filter((s) => s.id !== id)),
    [schedules, persist],
  );

  return { schedules, loaded, add, toggle, remove };
}

export function useIntegrations() {
  const [integrations, setIntegrations] = useState<IntegrationState[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const initial = readJson<IntegrationState[]>(INTEGRATIONS_KEY, []);
    const merged = INTEGRATIONS.map<IntegrationState>((meta) => {
      const existing = initial.find((i) => i.id === meta.id);
      return existing ?? { id: meta.id, status: "disconnected" };
    });
    setIntegrations(merged);
    setLoaded(true);
  }, []);

  const persist = useCallback((next: IntegrationState[]) => {
    setIntegrations(next);
    writeJson(INTEGRATIONS_KEY, next);
  }, []);

  const setStatus = useCallback(
    (id: IntegrationId, patch: Partial<IntegrationState>) => {
      persist(integrations.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    },
    [integrations, persist],
  );

  const connect = useCallback(
    async (id: IntegrationId, account: string) => {
      setStatus(id, { status: "connecting" });
      await sleep(900);
      setStatus(id, { status: "connected", account, lastSyncAt: Date.now() });
    },
    [setStatus],
  );

  const disconnect = useCallback(
    (id: IntegrationId) => {
      setStatus(id, { status: "disconnected", account: undefined, lastSyncAt: undefined });
    },
    [setStatus],
  );

  const sync = useCallback(
    async (id: IntegrationId) => {
      setStatus(id, { status: "connecting" });
      await sleep(700);
      setStatus(id, { status: "connected", lastSyncAt: Date.now() });
    },
    [setStatus],
  );

  return { integrations, loaded, connect, disconnect, sync };
}

// =============================================================================
// Simulated async operations
// =============================================================================

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface RunOptions {
  templateId: TemplateId;
  destination: Destination;
  expenses: Expense[];
}

export function recordsForTemplate(template: TemplateId, expenses: Expense[]): Expense[] {
  switch (template) {
    case "monthly-summary": {
      const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
      return expenses.filter((e) => new Date(e.date).getTime() >= cutoff);
    }
    case "tax-report": {
      const yearStart = `${new Date().getFullYear()}-01-01`;
      return expenses.filter((e) => e.date >= yearStart);
    }
    default:
      return expenses;
  }
}

export async function simulateExport(
  options: RunOptions,
  onProgress?: (stage: string) => void,
): Promise<{ recordCount: number; shareToken?: string }> {
  const records = recordsForTemplate(options.templateId, options.expenses);
  onProgress?.("Preparing dataset");
  await sleep(400);
  onProgress?.("Encoding for transport");
  await sleep(500);

  switch (options.destination.kind) {
    case "email":
      onProgress?.(`Dispatching to ${options.destination.to}`);
      await sleep(700);
      break;
    case "integration":
      onProgress?.(`Uploading to ${options.destination.id}`);
      await sleep(900);
      break;
    case "share":
      onProgress?.("Generating share link");
      await sleep(500);
      return { recordCount: records.length, shareToken: options.destination.token };
    case "download":
      onProgress?.("Finalizing download");
      await sleep(300);
      break;
  }
  return { recordCount: records.length };
}

// =============================================================================
// Sharing & QR
// =============================================================================

export function generateShareToken(): string {
  const bytes = new Uint8Array(9);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 14);
}

export function shareUrl(token: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://ledger.app";
  return `${origin}/share/${token}`;
}

// Deterministic mock QR-style SVG: hashes the input into a 21×21 pixel grid.
// This is NOT a real QR code — it's a visual placeholder for the cloud-share UI.
export function mockQrSvg(input: string, size = 144): string {
  const grid = 21;
  const cells = makeMockGrid(input, grid);
  const cell = size / grid;
  let rects = "";
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      if (cells[y][x]) {
        rects += `<rect x="${(x * cell).toFixed(2)}" y="${(y * cell).toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" />`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Share QR code (mock)"><rect width="${size}" height="${size}" fill="white"/><g fill="#0f172a">${rects}</g></svg>`;
}

function makeMockGrid(input: string, n: number): boolean[][] {
  // xorshift32 seeded from a simple string hash. Plenty for visual variety.
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const rng = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
  const grid: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      grid[y][x] = rng() > 0.55;
    }
  }
  // Stamp three finder-pattern squares (like a real QR) for recognizability.
  const stamp = (cx: number, cy: number) => {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const onEdge = Math.max(Math.abs(dx), Math.abs(dy)) === 3;
        const onCenter = Math.max(Math.abs(dx), Math.abs(dy)) <= 1;
        grid[y][x] = onEdge || onCenter;
      }
    }
  };
  stamp(3, 3);
  stamp(n - 4, 3);
  stamp(3, n - 4);
  return grid;
}

// =============================================================================
// Helpers
// =============================================================================

export function computeNextRun(cadence: ScheduleCadence, from: number): number {
  const d = new Date(from);
  switch (cadence) {
    case "daily":
      d.setDate(d.getDate() + 1);
      break;
    case "weekly":
      d.setDate(d.getDate() + 7);
      break;
    case "monthly":
      d.setMonth(d.getMonth() + 1);
      break;
  }
  d.setHours(8, 0, 0, 0);
  return d.getTime();
}

export function describeDestination(dest: Destination): string {
  switch (dest.kind) {
    case "download":
      return "Local download";
    case "email":
      return `Email · ${dest.to}`;
    case "integration": {
      const meta = INTEGRATIONS.find((i) => i.id === dest.id);
      return meta ? meta.name : dest.id;
    }
    case "share":
      return "Share link";
  }
}

export function templateById(id: TemplateId): ExportTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function relativeTime(ts: number, now = Date.now()): string {
  const diff = ts - now;
  const abs = Math.abs(diff);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const fmt = (n: number, unit: string) =>
    diff >= 0 ? `in ${n} ${unit}${n === 1 ? "" : "s"}` : `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (abs < minute) return diff >= 0 ? "in moments" : "just now";
  if (abs < hour) return fmt(Math.round(abs / minute), "minute");
  if (abs < day) return fmt(Math.round(abs / hour), "hour");
  return fmt(Math.round(abs / day), "day");
}

export function templateSummaryLine(template: TemplateId, expenses: Expense[]): string {
  const records = recordsForTemplate(template, expenses);
  const total = records.reduce((sum, r) => sum + r.amount, 0);
  return `${records.length} records · ${formatCurrency(total)}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// Re-export for components that need category data
export { CATEGORIES };
export type { Category };
