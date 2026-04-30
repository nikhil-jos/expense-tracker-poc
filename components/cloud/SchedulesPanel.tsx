"use client";

import { useState } from "react";
import {
  INTEGRATIONS,
  TEMPLATES,
  describeDestination,
  relativeTime,
  templateById,
  type Destination,
  type IntegrationId,
  type IntegrationState,
  type ScheduleCadence,
  type ScheduleEntry,
  type TemplateId,
} from "@/lib/cloudExport";

interface Props {
  schedules: ScheduleEntry[];
  integrations: IntegrationState[];
  onAdd: (entry: { templateId: TemplateId; cadence: ScheduleCadence; destination: Destination; enabled: boolean }) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

export function SchedulesPanel({ schedules, integrations, onAdd, onToggle, onRemove }: Props) {
  const [templateId, setTemplateId] = useState<TemplateId>("monthly-summary");
  const [cadence, setCadence] = useState<ScheduleCadence>("monthly");
  const [destKind, setDestKind] = useState<"download" | "email" | "integration">("email");
  const [emailTo, setEmailTo] = useState("");
  const [integrationId, setIntegrationId] = useState<IntegrationId>("google-sheets");

  const connectedIntegrations = integrations.filter((i) => i.status === "connected");

  const handleAdd = () => {
    let destination: Destination;
    if (destKind === "email") {
      if (!emailTo.trim()) return;
      destination = { kind: "email", to: emailTo.trim() };
    } else if (destKind === "integration") {
      destination = { kind: "integration", id: integrationId };
    } else {
      destination = { kind: "download" };
    }
    onAdd({ templateId, cadence, destination, enabled: true });
    setEmailTo("");
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-soft">
      <div className="border-b border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900">Schedule a backup</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Automate recurring exports. Runs are simulated locally for this preview.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Template">
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value as TemplateId)}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Cadence">
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as ScheduleCadence)}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </Field>
          <Field label="Destination">
            <select
              value={destKind}
              onChange={(e) => setDestKind(e.target.value as typeof destKind)}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            >
              <option value="email">Email</option>
              <option value="integration" disabled={connectedIntegrations.length === 0}>
                Integration {connectedIntegrations.length === 0 ? "(none connected)" : ""}
              </option>
              <option value="download">Browser download</option>
            </select>
          </Field>
          <Field label={destKind === "email" ? "Recipient" : destKind === "integration" ? "Integration" : "Where"}>
            {destKind === "email" ? (
              <input
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="you@team.com"
                className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            ) : destKind === "integration" ? (
              <select
                value={integrationId}
                onChange={(e) => setIntegrationId(e.target.value as IntegrationId)}
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm shadow-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
              >
                {connectedIntegrations.map((i) => {
                  const meta = INTEGRATIONS.find((m) => m.id === i.id)!;
                  return (
                    <option key={i.id} value={i.id}>
                      {meta.name}
                    </option>
                  );
                })}
              </select>
            ) : (
              <div className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500">
                Local download
              </div>
            )}
          </Field>
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={handleAdd}
            disabled={destKind === "email" && !emailTo.trim()}
            className="rounded-md bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300"
          >
            + Add schedule
          </button>
        </div>
      </div>

      <ul className="divide-y divide-slate-100">
        {schedules.length === 0 ? (
          <li className="p-6 text-center text-sm text-slate-500">
            No automated backups yet. Configure one above.
          </li>
        ) : (
          schedules.map((s) => {
            const tpl = templateById(s.templateId);
            return (
              <li key={s.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <span className="text-xl" aria-hidden="true">{tpl.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900">
                      {tpl.name}{" "}
                      <span className="text-slate-400">·</span>{" "}
                      <span className="text-slate-600 capitalize">{s.cadence}</span>
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      → {describeDestination(s.destination)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {s.enabled ? `Next run ${relativeTime(s.nextRunAt)}` : "Paused"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Toggle checked={s.enabled} onChange={() => onToggle(s.id)} />
                  <button
                    type="button"
                    onClick={() => onRemove(s.id)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remove schedule"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                      <path d="M3 6h18" />
                      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <path d="M19 6 18 20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-brand-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
          checked ? "translate-x-4" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}
