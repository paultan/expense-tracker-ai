'use client';

import { CalendarClock, Check, Link2, Mail, Play, Plus, Send, Unplug } from 'lucide-react';
import { btn, card } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { INTEGRATIONS, INTEGRATION_ORDER, destinationName, isIntegration } from '@/lib/cloud/integrations';
import { describeRule } from '@/lib/cloud/schedule';
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/cloud/templates';
import { relativeTime } from '@/lib/cloud/time';
import { DemoBadge, DestinationIcon, StatusDot } from '../bits';
import { useCloudDialogs } from '../CloudDialogs';
import { TEMPLATE_UI } from '../templateMeta';

function Templates() {
  const { open } = useCloudDialogs();
  return (
    <section aria-labelledby="templates-heading">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 id="templates-heading" className="text-base font-semibold text-slate-900">
            Start from a template
          </h2>
          <p className="text-sm text-slate-500">Purpose-built reports, ready for the people who need them.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TEMPLATE_ORDER.map((id) => {
          const t = TEMPLATES[id];
          const ui = TEMPLATE_UI[id];
          return (
            <article key={id} className={`${card} group flex flex-col overflow-hidden bg-gradient-to-b ${ui.soft}`}>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm" style={{ backgroundColor: ui.accent }}>
                    <ui.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${t.containsTransactions ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                    {t.containsTransactions ? 'Itemized' : 'Summary'}
                  </span>
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{t.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{t.tagline}</p>
                <ul className="mt-3 space-y-1 text-xs text-slate-600">
                  {t.includes.map((i) => (
                    <li key={i} className="flex gap-1.5">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex border-t border-slate-200/70 bg-white/60">
                <button type="button" onClick={() => open({ type: 'compose', templateId: id })} className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-white">
                  <Send className="h-3.5 w-3.5" aria-hidden /> Export
                </button>
                <button
                  type="button"
                  onClick={() => open({ type: 'compose', templateId: id, destination: 'link' })}
                  className="flex flex-1 items-center justify-center gap-1.5 border-l border-slate-200/70 py-2.5 text-sm font-medium text-slate-700 hover:bg-white"
                  aria-label={`Share ${t.name}`}
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden /> Share
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Connections() {
  const { state, disconnect } = useCloud();
  const { open } = useCloudDialogs();
  const { toast } = useToast();
  const count = Object.keys(state.connections).length;
  return (
    <section className={`${card} p-5`} aria-labelledby="apps-heading">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 id="apps-heading" className="flex items-center gap-2 text-base font-semibold text-slate-900">
            Connected apps <DemoBadge />
          </h2>
          <p className="text-sm text-slate-500">{count ? `${count} of ${INTEGRATION_ORDER.length} connected` : 'Send reports straight to the tools you use.'}</p>
        </div>
      </div>
      <ul className="divide-y divide-slate-100">
        {INTEGRATION_ORDER.map((id) => {
          const def = INTEGRATIONS[id];
          const c = state.connections[id];
          return (
            <li key={id} className="flex items-center gap-3 py-3">
              <DestinationIcon id={id} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                  {def.name}
                  {c && <StatusDot tone="green" />}
                </div>
                <div className="truncate text-xs text-slate-500">{c ? `${c.account} · ${c.target}` : `${def.kind} · ${def.description}`}</div>
              </div>
              {c ? (
                <button
                  type="button"
                  onClick={() => {
                    disconnect(id);
                    toast(`Disconnected ${def.name}`);
                  }}
                  className={`${btn.base} ${btn.ghost} px-2.5 py-1.5 text-xs`}
                  aria-label={`Disconnect ${def.name}`}
                >
                  <Unplug className="h-3.5 w-3.5" aria-hidden /> Disconnect
                </button>
              ) : (
                <button type="button" onClick={() => open({ type: 'connect', integration: id })} className={`${btn.base} ${btn.secondary} px-3 py-1.5 text-xs`} aria-label={`Connect ${def.name}`}>
                  Connect
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Automations() {
  const { state, setScheduleEnabled, runScheduleNow } = useCloud();
  const { open } = useCloudDialogs();
  const schedules = state.schedules;

  const presets = [
    {
      label: 'Weekly backup to Dropbox',
      icon: CalendarClock,
      prefill: { name: 'Weekly backup', templateId: 'full-ledger' as const, format: 'json' as const, destination: 'dropbox' as const, rule: { frequency: 'weekly' as const, time: '09:00', weekday: 1, dayOfMonth: 1 } },
    },
    {
      label: 'Monthly summary by email',
      icon: Mail,
      prefill: { name: 'Monthly summary email', templateId: 'monthly-summary' as const, format: 'html' as const, destination: 'email' as const, rule: { frequency: 'monthly' as const, time: '08:00', weekday: 1, dayOfMonth: 1 } },
    },
  ];

  return (
    <section className={`${card} p-5`} aria-labelledby="auto-heading">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 id="auto-heading" className="text-base font-semibold text-slate-900">
            Automations
          </h2>
          <p className="text-sm text-slate-500">Recurring exports that run in the background.</p>
        </div>
        <button type="button" onClick={() => open({ type: 'schedule' })} className={`${btn.base} ${btn.secondary} px-3 py-1.5 text-xs`}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> New
        </button>
      </div>

      {schedules.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center">
          <CalendarClock className="mx-auto h-7 w-7 text-slate-300" aria-hidden />
          <p className="mt-2 text-sm font-medium text-slate-700">No automations yet</p>
          <p className="text-xs text-slate-500">Try one of these:</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {presets.map((p) => (
              <button key={p.label} type="button" onClick={() => open({ type: 'schedule', prefill: p.prefill })} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200">
                <p.icon className="h-3.5 w-3.5" aria-hidden /> {p.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {schedules.map((s) => {
            const unconnected = isIntegration(s.destination) && !state.connections[s.destination];
            return (
              <li key={s.id} className="flex items-center gap-3 py-3">
                <DestinationIcon id={s.destination} />
                <button type="button" onClick={() => open({ type: 'schedule', schedule: s })} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-2 truncate text-sm font-medium text-slate-900 hover:underline">
                    {s.name}
                    {s.lastStatus && <StatusDot tone={s.lastStatus === 'success' ? 'green' : 'red'} />}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {describeRule(s.rule)} · {TEMPLATES[s.templateId].name} → {destinationName(s.destination)}
                  </div>
                  <div className={`truncate text-xs ${unconnected ? 'text-amber-700' : 'text-slate-400'}`}>
                    {[
                      s.enabled ? `Next run ${relativeTime(s.nextRunAt)}` : 'Paused',
                      unconnected && `${destinationName(s.destination)} not connected`,
                      s.lastRunAt && `last ran ${relativeTime(s.lastRunAt)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </button>
                <button type="button" onClick={() => runScheduleNow(s.id)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Run ${s.name} now`} title="Run now">
                  <Play className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={s.enabled}
                  aria-label={`${s.enabled ? 'Pause' : 'Resume'} ${s.name}`}
                  onClick={() => setScheduleEnabled(s.id, !s.enabled)}
                  className={`relative h-6 w-10 shrink-0 rounded-full transition ${s.enabled ? 'bg-brand-600' : 'bg-slate-300'}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s.enabled ? 'left-[18px]' : 'left-0.5'}`} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function Overview() {
  return (
    <div className="space-y-8">
      <Templates />
      <div className="grid gap-6 lg:grid-cols-2">
        <Connections />
        <Automations />
      </div>
    </div>
  );
}
