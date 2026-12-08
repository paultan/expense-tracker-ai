'use client';

import { useState } from 'react';
import { ClipboardCopy, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { btn, input, inputState, label } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { formatCell, sectionToTsv } from '@/lib/cloud/render';
import type { JobSpec } from '@/lib/cloud/types';
import { DemoBadge, DestinationIcon } from './bits';
import { useCloudDialogs } from './CloudDialogs';
import { useReport } from './useReport';

const COLS = 'ABCDEFGHIJKLMNOP';
const PREVIEW_ROWS = 12;

export function SheetsDialog({ spec }: { spec: JobSpec }) {
  const { state, runExport, saveSchedule } = useCloud();
  const { open, close } = useCloudDialogs();
  const { toast } = useToast();
  const model = useReport(spec.templateId, spec.params);
  const [name, setName] = useState(`${model.title} — ${model.period}`);
  const [tab, setTab] = useState(0);
  const [keepUpdated, setKeepUpdated] = useState(false);
  const connection = state.connections['google-sheets'];
  const section = model.sections[Math.min(tab, model.sections.length - 1)];

  const create = () => {
    void runExport({ ...spec, format: 'csv', sheet: { name: name.trim() || model.title } });
    if (keepUpdated) {
      saveSchedule({
        name: `Keep “${name.trim() || model.title}” updated`,
        templateId: spec.templateId,
        format: 'csv',
        destination: 'google-sheets',
        enabled: true,
        rule: { frequency: 'daily', time: '07:00', weekday: 1, dayOfMonth: 1 },
      });
    }
    close();
  };

  const copyTab = async () => {
    try {
      await navigator.clipboard.writeText(sectionToTsv(section));
      toast(`Copied “${section.title}” — paste into any spreadsheet`);
    } catch {
      toast('Clipboard access was blocked by the browser.', { kind: 'error' });
    }
  };

  const rows = [section.columns.map((c) => c.label), ...section.rows.slice(0, PREVIEW_ROWS).map((r) => section.columns.map((c) => formatCell(r[c.key], c.kind)))];

  return (
    <Modal open onClose={close} title="Send to Google Sheets" description="Each section becomes a tab. Numbers stay numbers, so formulas just work." size="xl">
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <DestinationIcon id="google-sheets" />
        <div className="min-w-0 flex-1 text-sm">
          <div className="font-medium text-slate-900">{connection ? connection.account : 'Not connected'}</div>
          <div className="text-slate-500">{connection ? connection.target : 'Connect a Google account to create spreadsheets.'}</div>
        </div>
        {!connection && (
          <button type="button" onClick={() => open({ type: 'connect', integration: 'google-sheets', resume: { type: 'sheets', spec } })} className={`${btn.base} ${btn.primary}`}>
            Connect
          </button>
        )}
        <DemoBadge />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div>
            <label htmlFor="sheet-name" className={label}>
              Spreadsheet name
            </label>
            <input id="sheet-name" data-autofocus value={name} onChange={(e) => setName(e.target.value)} className={`${input} ${inputState(!name.trim())}`} />
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
            <input type="checkbox" checked={keepUpdated} onChange={(e) => setKeepUpdated(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600" />
            <span className="text-sm">
              <span className="flex items-center gap-1.5 font-medium text-slate-900">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Keep this sheet updated
              </span>
              <span className="text-slate-500">Refresh it every morning at 7:00 with the latest expenses.</span>
            </span>
          </label>
          <p className="text-xs text-slate-500">
            {model.sections.length} tabs · {model.sections.reduce((n, s) => n + s.rows.length, 0)} data rows
          </p>
        </div>

        {/* Spreadsheet-style preview */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
            <FileSpreadsheet className="h-4 w-4 text-[#0f9d58]" aria-hidden />
            <span className="truncate text-sm font-medium text-slate-800">{name || 'Untitled spreadsheet'}</span>
          </div>
          <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-1 text-xs text-slate-500">
            <span className="font-mono italic">fx</span>
            <span className="truncate font-mono">{section.columns[0]?.label}</span>
          </div>
          <div className="max-h-[300px] overflow-auto">
            <table className="border-collapse font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="sticky left-0 top-0 z-10 w-8 border border-slate-200 bg-slate-100" />
                  {section.columns.map((_, i) => (
                    <th key={i} className="sticky top-0 min-w-[88px] border border-slate-200 bg-slate-100 px-2 py-0.5 font-normal text-slate-500">
                      {COLS[i]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, ri) => (
                  <tr key={ri}>
                    <td className="sticky left-0 border border-slate-200 bg-slate-100 px-1 text-center text-slate-500">{ri + 1}</td>
                    {r.map((v, ci) => (
                      <td
                        key={ci}
                        className={`max-w-[180px] truncate border border-slate-200 px-2 py-0.5 ${ri === 0 ? 'bg-slate-50 font-semibold text-slate-800' : 'text-slate-700'} ${
                          ri > 0 && ['currency', 'number', 'percent'].includes(section.columns[ci].kind) ? 'text-right' : ''
                        }`}
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-0.5 overflow-x-auto border-t border-slate-200 bg-slate-50 px-2 pt-1" role="tablist" aria-label="Sheet tabs">
            {model.sections.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === tab}
                onClick={() => setTab(i)}
                className={`whitespace-nowrap rounded-t-md px-3 py-1.5 text-xs font-medium ${i === tab ? 'bg-white text-[#0f9d58] shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => open({ type: 'compose', templateId: spec.templateId, params: spec.params, destination: 'google-sheets' })} className={`${btn.base} ${btn.ghost}`}>
            Back
          </button>
          <button type="button" onClick={copyTab} className={`${btn.base} ${btn.ghost}`} title="Copies this tab as tab-separated values">
            <ClipboardCopy className="h-4 w-4" aria-hidden /> Copy tab for pasting
          </button>
        </div>
        <button type="button" onClick={create} disabled={!connection || !name.trim()} className={`${btn.base} ${btn.primary}`}>
          Create spreadsheet
        </button>
      </div>
    </Modal>
  );
}
