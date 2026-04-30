"use client";

import { useState } from "react";
import {
  recordsForTemplate,
  simulateExport,
  templateById,
  useExportHistory,
  useIntegrations,
  useSchedules,
  type Destination,
  type HistoryEntry,
  type IntegrationId,
  type TemplateId,
} from "@/lib/cloudExport";
import { useExpenses } from "@/lib/storage";
import { useToast } from "@/lib/toast";
import { TemplatesGrid } from "@/components/cloud/TemplatesGrid";
import { IntegrationsPanel } from "@/components/cloud/IntegrationsPanel";
import { EmailCard } from "@/components/cloud/EmailCard";
import { ShareCard } from "@/components/cloud/ShareCard";
import { SchedulesPanel } from "@/components/cloud/SchedulesPanel";
import { HistoryPanel } from "@/components/cloud/HistoryPanel";
import { StatusDot } from "@/components/cloud/StatusDot";

export default function ExportHubPage() {
  const { expenses, loaded } = useExpenses();
  const { history, append, update, remove, clear } = useExportHistory();
  const {
    integrations,
    connect,
    disconnect,
    sync,
  } = useIntegrations();
  const { schedules, add: addSchedule, toggle: toggleSchedule, remove: removeSchedule } = useSchedules();
  const { show } = useToast();
  const [runningTemplate, setRunningTemplate] = useState<TemplateId | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  const connectedCount = integrations.filter((i) => i.status === "connected").length;

  const recordExport = (
    templateId: TemplateId,
    destination: Destination,
    extra?: Partial<HistoryEntry>,
  ): HistoryEntry => {
    const entry: HistoryEntry = {
      id: `exp_${Date.now().toString(36)}`,
      templateId,
      destination,
      recordCount: recordsForTemplate(templateId, expenses).length,
      createdAt: Date.now(),
      status: "running",
      ...extra,
    };
    append(entry);
    return entry;
  };

  const runTemplate = async (templateId: TemplateId) => {
    setRunningTemplate(templateId);
    const entry = recordExport(templateId, { kind: "download" });
    try {
      const { recordCount } = await simulateExport(
        { templateId, destination: { kind: "download" }, expenses },
        setProgress,
      );
      update(entry.id, { status: "succeeded", recordCount });
      const tpl = templateById(templateId);
      show(`${tpl.name} ready · ${recordCount} records`, "success");
    } catch {
      update(entry.id, { status: "failed" });
      show("Export failed", "error");
    } finally {
      setRunningTemplate(null);
      setProgress(null);
    }
  };

  const sendEmail = async (to: string, templateId: TemplateId, _message: string) => {
    const dest: Destination = { kind: "email", to };
    const entry = recordExport(templateId, dest);
    try {
      const { recordCount } = await simulateExport(
        { templateId, destination: dest, expenses },
        setProgress,
      );
      update(entry.id, { status: "succeeded", recordCount });
      show(`Report queued for ${to}`, "success");
    } catch {
      update(entry.id, { status: "failed" });
      show("Failed to send email", "error");
    } finally {
      setProgress(null);
    }
  };

  const createShare = async (token: string, expiresInHours: number) => {
    const dest: Destination = { kind: "share", token };
    const entry = recordExport("raw-export", dest, { shareToken: token });
    try {
      await simulateExport(
        { templateId: "raw-export", destination: dest, expenses },
        setProgress,
      );
      update(entry.id, { status: "succeeded" });
      show(
        expiresInHours === 0 ? "Public link created" : `Link active for ${expiresInHours}h`,
        "success",
      );
    } catch {
      update(entry.id, { status: "failed" });
      show("Could not generate share link", "error");
    } finally {
      setProgress(null);
    }
  };

  const handleConnect = async (id: IntegrationId, account: string) => {
    await connect(id, account);
    show(`${id} connected as ${account}`, "success");
  };

  const handleDisconnect = (id: IntegrationId) => {
    disconnect(id);
    show(`${id} disconnected`, "info");
  };

  const handleSync = async (id: IntegrationId) => {
    await sync(id);
    const dest: Destination = { kind: "integration", id };
    const entry = recordExport("raw-export", dest);
    update(entry.id, { status: "succeeded" });
    show(`Synced to ${id}`, "success");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Hero */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-brand-600 via-brand-500 to-violet-500 p-6 text-white shadow-soft">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
              Cloud Export
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Send your data anywhere</h1>
            <p className="mt-1 max-w-xl text-sm text-white/80">
              Templates, scheduled backups, and integrations with the tools your team already uses.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Pill>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> {connectedCount} connected
            </Pill>
            <Pill>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> {schedules.filter((s) => s.enabled).length} active schedules
            </Pill>
            <Pill>
              <span className="h-1.5 w-1.5 rounded-full bg-sky-300" /> {history.length} runs logged
            </Pill>
          </div>
        </div>
        {progress && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white">
            <Spinner /> {progress}…
          </div>
        )}
      </div>

      {!loaded ? (
        <Skeleton />
      ) : (
        <div className="space-y-8">
          <section>
            <SectionHeader
              title="Templates"
              subtitle="One-click reports formatted for a specific use case."
            />
            <TemplatesGrid expenses={expenses} onRun={runTemplate} runningId={runningTemplate} />
          </section>

          <section>
            <SectionHeader
              title="Send & share"
              subtitle="Push reports to a teammate or generate a temporary public link."
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <EmailCard onSend={sendEmail} />
              <ShareCard onCreate={createShare} />
            </div>
          </section>

          <section>
            <SectionHeader
              title="Integrations"
              subtitle="Connect cloud services to back up or mirror your data."
              right={
                <div className="hidden items-center gap-3 sm:flex">
                  <StatusDot status="connected" label={`${connectedCount} active`} />
                </div>
              }
            />
            <IntegrationsPanel
              integrations={integrations}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              onSync={handleSync}
            />
          </section>

          <section>
            <SectionHeader
              title="Scheduled backups"
              subtitle="Run an export automatically — daily, weekly, or monthly."
            />
            <SchedulesPanel
              schedules={schedules}
              integrations={integrations}
              onAdd={addSchedule}
              onToggle={toggleSchedule}
              onRemove={removeSchedule}
            />
          </section>

          <section>
            <SectionHeader
              title="Activity"
              subtitle="Every export, scheduled run, and share link from this device."
            />
            <HistoryPanel history={history} onClear={clear} onRemove={remove} />
          </section>
        </div>
      )}

    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      {right}
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium text-white ring-1 ring-white/20 backdrop-blur">
      {children}
    </span>
  );
}

function Spinner() {
  return (
    <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
