'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import { ExternalLink, FileText, Paperclip, Send, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { btn, input, inputState, label } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { FORMATS, byteLength, formatCell, renderReport } from '@/lib/cloud/render';
import { formatBytes } from '@/lib/cloud/time';
import type { JobSpec, ReportFormat } from '@/lib/cloud/types';
import { DemoBadge, Segmented } from './bits';
import { useCloudDialogs } from './CloudDialogs';
import { useReport } from './useReport';

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const FORMATS_FOR_EMAIL: ReportFormat[] = ['html', 'csv', 'markdown', 'json'];

export function EmailDialog({ spec }: { spec: JobSpec }) {
  const { runExport } = useCloud();
  const { open, close } = useCloudDialogs();
  const model = useReport(spec.templateId, spec.params);
  const [recipients, setRecipients] = useState<string[]>(spec.email?.to ?? []);
  const [draft, setDraft] = useState('');
  const [subject, setSubject] = useState(spec.email?.subject ?? `${model.title} — ${model.period}`);
  const [message, setMessage] = useState(spec.email?.message ?? `Hi,\n\nHere's the ${model.title.toLowerCase()} for ${model.period}.\n\nThanks!`);
  const [format, setFormat] = useState<ReportFormat>(FORMATS_FOR_EMAIL.includes(spec.format) ? spec.format : 'html');
  const [error, setError] = useState<string | null>(null);

  const file = useMemo(() => renderReport(model, format), [model, format]);
  const size = useMemo(() => byteLength(file.content), [file]);

  const commit = (raw: string) => {
    const parts = raw.split(/[\s,;]+/).filter(Boolean);
    const bad = parts.filter((p) => !EMAIL.test(p));
    const good = parts.filter((p) => EMAIL.test(p) && !recipients.includes(p));
    if (good.length) setRecipients((r) => [...r, ...good]);
    setDraft(bad.join(' '));
    setError(bad.length ? `“${bad[0]}” doesn't look like an email address.` : null);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (['Enter', ',', ';', 'Tab'].includes(e.key) && draft.trim()) {
      if (e.key !== 'Tab') e.preventDefault();
      commit(draft);
    } else if (e.key === 'Backspace' && !draft && recipients.length) {
      setRecipients((r) => r.slice(0, -1));
    }
  };

  const allRecipients = useMemo(
    () => [...recipients, ...draft.split(/[\s,;]+/).filter((p) => EMAIL.test(p) && !recipients.includes(p))],
    [recipients, draft],
  );
  const canSend = allRecipients.length > 0 && subject.trim().length > 0;

  const send = () => {
    if (draft.trim()) commit(draft);
    if (!canSend) {
      setError('Add at least one recipient.');
      return;
    }
    void runExport({ ...spec, format, email: { to: allRecipients, subject: subject.trim(), message } });
    close();
  };

  // Real fallback: hand a plain-text draft to the user's mail app (attachments aren't possible via mailto).
  const mailto = useMemo(() => {
    const kpis = model.kpis.map((k) => `• ${k.label}: ${formatCell(k.value, k.kind === 'category' ? 'text' : k.kind)}`).join('\n');
    const body = `${message}\n\n${model.title} — ${model.period}\n${kpis}\n`;
    return `mailto:${allRecipients.map(encodeURIComponent).join(',')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [allRecipients, message, model, subject]);

  return (
    <Modal open onClose={close} title="Email report" description={`${model.title} · ${model.period}`} size="xl">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="email-to" className={label}>
              To
            </label>
            <div
              className={`flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-brand-500/30 ${
                error ? 'border-red-300' : 'border-slate-200 focus-within:border-brand-500'
              }`}
            >
              {recipients.map((r) => (
                <span key={r} className="inline-flex items-center gap-1 rounded-md bg-brand-50 py-0.5 pl-2 pr-1 text-sm text-brand-800">
                  {r}
                  <button type="button" onClick={() => setRecipients((list) => list.filter((x) => x !== r))} className="rounded p-0.5 hover:bg-brand-100" aria-label={`Remove ${r}`}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                id="email-to"
                data-autofocus
                type="email"
                multiple
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKey}
                onBlur={() => draft.trim() && commit(draft)}
                placeholder={recipients.length ? '' : 'name@example.com, another@example.com'}
                className="min-w-[10rem] flex-1 border-0 bg-transparent px-1 py-1 text-sm focus:outline-none"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'email-to-error' : undefined}
              />
            </div>
            {error && (
              <p id="email-to-error" className="mt-1.5 text-xs text-red-600">
                {error}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="email-subject" className={label}>
              Subject
            </label>
            <input id="email-subject" value={subject} onChange={(e) => setSubject(e.target.value)} className={`${input} ${inputState(false)}`} />
          </div>
          <div>
            <label htmlFor="email-message" className={label}>
              Message
            </label>
            <textarea id="email-message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={`${input} ${inputState(false)} resize-y`} />
          </div>
          <div>
            <span className={label}>Attach as</span>
            <Segmented label="Attachment format" value={format} onChange={setFormat} options={FORMATS_FOR_EMAIL.map((f) => ({ value: f, label: FORMATS[f].label }))} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Preview</div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="space-y-1 border-b border-slate-100 px-4 py-3 text-sm">
              <div className="flex gap-2">
                <span className="w-14 shrink-0 text-slate-400">From</span>
                <span className="text-slate-700">Expense Tracker (on your behalf)</span>
              </div>
              <div className="flex gap-2">
                <span className="w-14 shrink-0 text-slate-400">To</span>
                <span className="min-w-0 truncate text-slate-700">{allRecipients.join(', ') || '—'}</span>
              </div>
              <div className="flex gap-2">
                <span className="w-14 shrink-0 text-slate-400">Subject</span>
                <span className="min-w-0 truncate font-medium text-slate-900">{subject || '—'}</span>
              </div>
            </div>
            <div className="space-y-4 px-4 py-4">
              <p className="whitespace-pre-wrap text-sm text-slate-700">{message}</p>
              <div className="grid grid-cols-2 gap-2">
                {model.kpis.slice(0, 4).map((k) => (
                  <div key={k.label} className="rounded-lg bg-slate-50 px-3 py-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</div>
                    <div className="text-sm font-semibold tabular-nums text-slate-900">{formatCell(k.value, k.kind === 'category' ? 'text' : k.kind)}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-rose-50 text-rose-600">
                  <FileText className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{file.fileName}</span>
                  <span className="text-xs text-slate-500">{formatBytes(size)}</span>
                </span>
                <Paperclip className="h-4 w-4 text-slate-400" aria-hidden />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => open({ type: 'compose', templateId: spec.templateId, params: spec.params, destination: 'email', format })} className={`${btn.base} ${btn.ghost}`}>
            Back
          </button>
          <a href={mailto} className={`${btn.base} ${btn.ghost}`} title="Opens a plain-text draft in your email app (no attachment)">
            <ExternalLink className="h-4 w-4" aria-hidden /> Open in mail app
          </a>
        </div>
        <div className="flex items-center justify-end gap-3">
          <DemoBadge />
          <button type="button" onClick={send} disabled={!canSend} className={`${btn.base} ${btn.primary}`}>
            <Send className="h-4 w-4" aria-hidden /> Send
          </button>
        </div>
      </div>
    </Modal>
  );
}
