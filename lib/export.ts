import { CATEGORIES, type Category, type Expense } from "./types";
import { formatCurrency, formatDate } from "./utils";

export type ExportFormat = "csv" | "json" | "pdf";

export interface ExportFilters {
  from: string;
  to: string;
  categories: Category[];
}

export interface ExportConfig extends ExportFilters {
  format: ExportFormat;
  filename: string;
}

export const ALL_CATEGORIES: Category[] = [...CATEGORIES];

export function defaultFilters(): ExportFilters {
  return { from: "", to: "", categories: ALL_CATEGORIES };
}

export function suggestedFilename(format: ExportFormat, filters: ExportFilters): string {
  const today = new Date().toISOString().slice(0, 10);
  const range =
    filters.from && filters.to
      ? `_${filters.from}_to_${filters.to}`
      : filters.from
        ? `_from_${filters.from}`
        : filters.to
          ? `_to_${filters.to}`
          : "";
  return `expenses${range}_${today}.${format}`;
}

export function applyExportFilters(
  expenses: Expense[],
  filters: ExportFilters,
): Expense[] {
  const allowed = new Set(filters.categories);
  return expenses
    .filter((e) => {
      if (filters.from && e.date < filters.from) return false;
      if (filters.to && e.date > filters.to) return false;
      if (!allowed.has(e.category)) return false;
      return true;
    })
    .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export interface ExportSummary {
  count: number;
  total: number;
  byCategory: { category: Category; count: number; total: number }[];
  earliest?: string;
  latest?: string;
}

export function summarize(expenses: Expense[]): ExportSummary {
  if (expenses.length === 0) {
    return { count: 0, total: 0, byCategory: [] };
  }
  const totals = new Map<Category, { count: number; total: number }>();
  let total = 0;
  let earliest = expenses[0].date;
  let latest = expenses[0].date;
  for (const e of expenses) {
    total += e.amount;
    if (e.date < earliest) earliest = e.date;
    if (e.date > latest) latest = e.date;
    const cur = totals.get(e.category) ?? { count: 0, total: 0 };
    cur.count += 1;
    cur.total += e.amount;
    totals.set(e.category, cur);
  }
  const byCategory = Array.from(totals.entries())
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.total - a.total);
  return { count: expenses.length, total, byCategory, earliest, latest };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCSV(expenses: Expense[]): string {
  const header = ["Date", "Category", "Amount", "Description"];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.amount.toFixed(2),
    e.description,
  ]);
  return [header, ...rows]
    .map((row) => row.map((c) => escapeCsvCell(String(c))).join(","))
    .join("\r\n");
}

export function buildJSON(expenses: Expense[], filters: ExportFilters): string {
  const summary = summarize(expenses);
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      filters: {
        from: filters.from || null,
        to: filters.to || null,
        categories: filters.categories,
      },
      summary: {
        count: summary.count,
        total: summary.total,
        earliest: summary.earliest ?? null,
        latest: summary.latest ?? null,
        byCategory: summary.byCategory,
      },
      expenses: expenses.map((e) => ({
        id: e.id,
        date: e.date,
        category: e.category,
        amount: e.amount,
        description: e.description,
        createdAt: new Date(e.createdAt).toISOString(),
      })),
    },
    null,
    2,
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildPdfHtml(
  expenses: Expense[],
  filters: ExportFilters,
  title: string,
): string {
  const summary = summarize(expenses);
  const rangeLabel =
    filters.from && filters.to
      ? `${formatDate(filters.from)} – ${formatDate(filters.to)}`
      : filters.from
        ? `From ${formatDate(filters.from)}`
        : filters.to
          ? `Through ${formatDate(filters.to)}`
          : "All dates";
  const categoryLabel =
    filters.categories.length === ALL_CATEGORIES.length
      ? "All categories"
      : filters.categories.join(", ");
  const rows = expenses
    .map(
      (e) => `
      <tr>
        <td>${escapeHtml(formatDate(e.date))}</td>
        <td>${escapeHtml(e.category)}</td>
        <td class="num">${escapeHtml(formatCurrency(e.amount))}</td>
        <td>${escapeHtml(e.description)}</td>
      </tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; color: #0f172a; margin: 32px; }
  header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
  h1 { margin: 0 0 4px 0; font-size: 22px; }
  .meta { color: #64748b; font-size: 12px; }
  .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
  .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
  .card .label { color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
  .card .value { font-size: 18px; font-weight: 600; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f8fafc; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  tfoot td { font-weight: 600; border-top: 2px solid #0f172a; border-bottom: none; }
  @media print { body { margin: 16mm; } }
</style>
</head>
<body>
<header>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta">Generated ${escapeHtml(new Date().toLocaleString())}</div>
  <div class="meta">${escapeHtml(rangeLabel)} · ${escapeHtml(categoryLabel)}</div>
</header>
<section class="summary">
  <div class="card"><div class="label">Records</div><div class="value">${summary.count}</div></div>
  <div class="card"><div class="label">Total</div><div class="value">${escapeHtml(formatCurrency(summary.total))}</div></div>
  <div class="card"><div class="label">Categories</div><div class="value">${summary.byCategory.length}</div></div>
</section>
<table>
  <thead>
    <tr><th>Date</th><th>Category</th><th class="num">Amount</th><th>Description</th></tr>
  </thead>
  <tbody>${rows || `<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:24px">No records</td></tr>`}</tbody>
  ${
    summary.count > 0
      ? `<tfoot><tr><td colspan="2">Total</td><td class="num">${escapeHtml(formatCurrency(summary.total))}</td><td></td></tr></tfoot>`
      : ""
  }
</table>
<script>window.addEventListener("load", () => { setTimeout(() => window.print(), 150); });</script>
</body>
</html>`;
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function openPrintWindow(html: string): void {
  const win = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
  if (!win) {
    throw new Error("Popup blocked — allow popups to export PDF.");
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export async function runExport(
  expenses: Expense[],
  config: ExportConfig,
): Promise<{ count: number }> {
  const filtered = applyExportFilters(expenses, config);
  const filename = ensureExtension(config.filename, config.format);

  switch (config.format) {
    case "csv":
      triggerDownload(filename, buildCSV(filtered), "text/csv");
      break;
    case "json":
      triggerDownload(filename, buildJSON(filtered, config), "application/json");
      break;
    case "pdf": {
      const title = filename.replace(/\.pdf$/i, "");
      openPrintWindow(buildPdfHtml(filtered, config, title));
      break;
    }
  }
  return { count: filtered.length };
}

function ensureExtension(filename: string, format: ExportFormat): string {
  const trimmed = filename.trim() || `expenses.${format}`;
  return trimmed.toLowerCase().endsWith(`.${format}`) ? trimmed : `${trimmed}.${format}`;
}
