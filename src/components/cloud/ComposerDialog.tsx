'use client';

import { useMemo, useState } from 'react';
import { CalendarClock, Check, ClipboardCopy, EyeOff, Users } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { btn, input, inputState, label } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useExpenses } from '@/context/ExpensesContext';
import { useToast } from '@/context/ToastContext';
import { BUILTIN_DESTINATIONS, INTEGRATIONS, INTEGRATION_ORDER, formatsFor, isIntegration } from '@/lib/cloud/integrations';
import { FORMATS, toMarkdown } from '@/lib/cloud/render';
import { TEMPLATES, TEMPLATE_ORDER, availableMonths, availableYears, defaultParams } from '@/lib/cloud/templates';
import type { DestinationId, ReportFormat, TemplateId, TemplateParams } from '@/lib/cloud/types';
import { formatMonthLabel, monthKey, todayKey } from '@/lib/format';
import { DemoBadge, DestinationIcon, Segmented } from './bits';
import { useCloudDialogs, type CloudDialog } from './CloudDialogs';
import { ReportView } from './ReportView';
import { TEMPLATE_UI } from './templateMeta';
import { useReport } from './useReport';

export function ComposerDialog({ initial }: { initial: Extract<CloudDialog, { type: 'compose' }> }) {
  const { expenses } = useExpenses();
  const { state, runExport } = useCloud();
  const { open, close } = useCloudDialogs();
  const { toast } = useToast();

  const [templateId, setTemplateId] = useState<TemplateId>(initial.templateId ?? 'monthly-summary');
  const [params, setParams] = useState<TemplateParams>(() => initial.params ?? defaultParams(TEMPLATES[initial.templateId ?? 'monthly-summary'], expenses));
  const [destination, setDestination] = useState<DestinationId>(initial.destination ?? 'download');
  const [format, setFormat] = useState<ReportFormat>(initial.format ?? TEMPLATES[templateId].defaultFormat);

  const def = TEMPLATES[templateId];
  const model = useReport(templateId, params);
  const formats = formatsFor(destination);
  const effectiveFormat = formats.length === 0 ? format : formats.includes(format) ? format : formats[0];

  const months = useMemo(() => {
    const list = availableMonths(expenses);
    const current = monthKey(todayKey());
    return list.includes(current) ? list : [current, ...list];
  }, [expenses]);
  const years = useMemo(() => {
    const list = availableYears(expenses);
    const current = new Date().getFullYear();
    return list.includes(current) ? list : [current, ...list];
  }, [expenses]);

  const pickTemplate = (id: TemplateId) => {
    setTemplateId(id);
    setParams(defaultParams(TEMPLATES[id], expenses));
    setFormat(TEMPLATES[id].defaultFormat);
  };

  const pickDestination = (d: DestinationId) => {
    if (isIntegration(d) && !state.connections[d]) {
      open({ type: 'connect', integration: d, resume: { type: 'compose', templateId, params, destination: d, format } });
      return;
    }
    setDestination(d);
  };

  const spec = { templateId, params, format: effectiveFormat, destination, trigger: 'manual' as const };

  const primary = () => {
    if (destination === 'email') return open({ type: 'email', spec });
    if (destination === 'google-sheets') return open({ type: 'sheets', spec });
    if (destination === 'link') return open({ type: 'share', spec });
    void runExport(spec);
    close();
  };

  const verb = isIntegration(destination) ? INTEGRATIONS[destination].verb : BUILTIN_DESTINATIONS[destination].verb;

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(model));
      toast('Copied as Markdown — paste into Notion, Slack or a doc');
    } catch {
      toast('Clipboard access was blocked by the browser.', { kind: 'error' });
    }
  };

  const destinations: DestinationId[] = ['download', 'email', 'link', ...INTEGRATION_ORDER];

  return (
    <Modal open onClose={close} title="New export" description="Pick a template, where it should go, and check the preview." size="xl">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="space-y-6">
          <fieldset>
            <legend className={label}>Template</legend>
            <div className="space-y-2" role="radiogroup" aria-label="Template">
              {TEMPLATE_ORDER.map((id) => {
                const t = TEMPLATES[id];
                const ui = TEMPLATE_UI[id];
                const on = id === templateId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    {...(on ? { 'data-autofocus': true } : {})}
                    onClick={() => pickTemplate(id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                      on ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ backgroundColor: ui.accent }}>
                      <ui.icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900">{t.name}</span>
                      <span className="block text-xs leading-snug text-slate-500">{t.tagline}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {def.param !== 'none' && (
            <div>
              <label htmlFor="composer-period" className={label}>
                {def.param === 'year' ? 'Tax year' : 'Month'}
              </label>
              <select
                id="composer-period"
                className={`${input} ${inputState(false)}`}
                value={def.param === 'year' ? String(params.year) : params.month}
                onChange={(e) => setParams(def.param === 'year' ? { year: Number(e.target.value) } : { month: e.target.value })}
              >
                {def.param === 'year'
                  ? years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))
                  : months.map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(m, 'long')}
                      </option>
                    ))}
              </select>
            </div>
          )}

          <fieldset>
            <legend className={label}>Send to</legend>
            <div className="grid grid-cols-3 gap-2">
              {destinations.map((d) => {
                const on = d === destination;
                const connected = !isIntegration(d) || Boolean(state.connections[d]);
                const name = isIntegration(d) ? INTEGRATIONS[d].name : BUILTIN_DESTINATIONS[d].name;
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickDestination(d)}
                    title={connected ? name : `Connect ${name}`}
                    className={`relative flex flex-col items-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition ${
                      on ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <DestinationIcon id={d} size="sm" />
                    <span className="w-full truncate text-[11px] font-medium leading-tight text-slate-700">{name}</span>
                    {isIntegration(d) && (
                      <span className={`text-[10px] font-medium ${connected ? 'text-emerald-600' : 'text-brand-600'}`}>{connected ? 'Connected' : 'Connect'}</span>
                    )}
                    {on && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-brand-600" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {formats.length > 1 ? (
            <div>
              <span className={label} id="composer-format">
                Format
              </span>
              <Segmented label="Format" value={effectiveFormat} onChange={setFormat} options={formats.map((f) => ({ value: f, label: FORMATS[f].label }))} />
              <p className="mt-1.5 text-xs text-slate-500">{FORMATS[effectiveFormat].description}</p>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
              {destination === 'link'
                ? 'Share links open as an interactive page. Recipients can download CSV, Markdown or a web page from there.'
                : destination === 'google-sheets'
                  ? 'Each report section becomes its own tab in the spreadsheet.'
                  : `${isIntegration(destination) ? INTEGRATIONS[destination].name : ''} receives the report as Markdown.`}
            </p>
          )}
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Preview</div>
              <div className="text-base font-semibold text-slate-900">
                {model.title} · {model.period}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                def.containsTransactions ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {def.containsTransactions ? <Users className="h-3.5 w-3.5" aria-hidden /> : <EyeOff className="h-3.5 w-3.5" aria-hidden />}
              {def.containsTransactions ? 'Lists every expense' : 'Summary level'}
            </span>
          </div>
          <div className="max-h-[52vh] overflow-y-auto pr-1">
            <ReportView model={model} compact />
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              open({
                type: 'schedule',
                prefill: {
                  name: `${def.name} → ${isIntegration(destination) ? INTEGRATIONS[destination].name : BUILTIN_DESTINATIONS[destination === 'link' ? 'download' : destination].name}`,
                  templateId,
                  format: effectiveFormat,
                  destination: destination === 'link' ? 'download' : destination,
                },
              })
            }
            className={`${btn.base} ${btn.ghost}`}
          >
            <CalendarClock className="h-4 w-4" aria-hidden /> Automate…
          </button>
          <button type="button" onClick={copyMarkdown} className={`${btn.base} ${btn.ghost}`}>
            <ClipboardCopy className="h-4 w-4" aria-hidden /> Copy as Markdown
          </button>
        </div>
        <div className="flex items-center justify-end gap-3">
          {isIntegration(destination) && <DemoBadge />}
          <button type="button" onClick={close} className={`${btn.base} ${btn.secondary}`}>
            Cancel
          </button>
          <button type="button" onClick={primary} className={`${btn.base} ${btn.primary}`}>
            <DestinationIcon id={destination} size="sm" />
            {verb}
          </button>
        </div>
      </div>
    </Modal>
  );
}
