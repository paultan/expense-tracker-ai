'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Clock, Download, FileWarning, Loader2, Lock, Printer, ShieldCheck } from 'lucide-react';
import { btn, card, input, inputState, label } from '@/components/ui/styles';
import { FORMATS, renderReport } from '@/lib/cloud/render';
import { ShareError, decodeShare, isEncryptedToken, isExpired, type SharePayload } from '@/lib/cloud/share';
import { formatDateTime, relativeTime } from '@/lib/cloud/time';
import type { ReportFormat } from '@/lib/cloud/types';
import { ReportView } from './ReportView';

type View =
  | { kind: 'loading' }
  | { kind: 'passphrase'; token: string; error?: string; busy?: boolean }
  | { kind: 'ready'; payload: SharePayload; encrypted: boolean }
  | { kind: 'expired'; payload: SharePayload }
  | { kind: 'error'; message: string };

/** Read-only viewer for a report carried in the URL fragment. Never touches local expense data. */
export function SharedReport() {
  const [view, setView] = useState<View>({ kind: 'loading' });

  const load = useCallback(async (token: string, passphrase?: string) => {
    try {
      const payload = await decodeShare(token, passphrase);
      setView(isExpired(payload) ? { kind: 'expired', payload } : { kind: 'ready', payload, encrypted: isEncryptedToken(token) });
    } catch (err) {
      if (err instanceof ShareError && err.code === 'needs-passphrase') setView({ kind: 'passphrase', token });
      else if (err instanceof ShareError && err.code === 'bad-passphrase') setView({ kind: 'passphrase', token, error: err.message });
      else setView({ kind: 'error', message: err instanceof Error ? err.message : 'This link could not be opened.' });
    }
  }, []);

  useEffect(() => {
    const read = () => {
      const token = window.location.hash.slice(1);
      if (!token) setView({ kind: 'error', message: 'This link is missing its report. Ask the sender to copy the full link.' });
      else void load(token);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [load]);

  if (view.kind === 'loading') {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Opening shared report…
      </div>
    );
  }

  if (view.kind === 'passphrase') return <PassphraseGate view={view} onSubmit={(p) => { setView({ ...view, busy: true, error: undefined }); void load(view.token, p); }} />;

  if (view.kind === 'error' || view.kind === 'expired') {
    return (
      <div className={`${card} mx-auto mt-10 max-w-md px-6 py-12 text-center`}>
        {view.kind === 'expired' ? <Clock className="mx-auto h-9 w-9 text-slate-300" aria-hidden /> : <FileWarning className="mx-auto h-9 w-9 text-slate-300" aria-hidden />}
        <h1 className="mt-4 text-lg font-semibold text-slate-900">{view.kind === 'expired' ? 'This link has expired' : "Can't open this report"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {view.kind === 'expired'
            ? `${view.payload.report.title} · ${view.payload.report.period} expired ${relativeTime(view.payload.expiresAt!)}. Ask the sender for a new link.`
            : view.message}
        </p>
      </div>
    );
  }

  const { payload, encrypted } = view;
  const { report } = payload;
  const download = (format: ReportFormat) => {
    const file = renderReport(report, format);
    const url = URL.createObjectURL(new Blob([file.content], { type: file.mimeType }));
    const a = Object.assign(document.createElement('a'), { href: url, download: file.fileName });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <div className={`${card} overflow-hidden`}>
        <div className="h-1.5 bg-gradient-to-r from-brand-600 to-violet-600" />
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Shared report</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{report.title}</h1>
            <p className="text-slate-500">{report.period}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">Shared {relativeTime(payload.createdAt)}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{payload.expiresAt ? `Expires ${formatDateTime(payload.expiresAt)}` : 'No expiry'}</span>
              {encrypted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 font-medium text-violet-700">
                  <Lock className="h-3 w-3" aria-hidden /> End-to-end encrypted
                </span>
              )}
            </div>
            {payload.note && <blockquote className="mt-4 border-l-2 border-brand-200 pl-3 text-sm italic text-slate-600">“{payload.note}”</blockquote>}
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            {(['csv', 'html', 'markdown'] as const).map((f) => (
              <button key={f} type="button" onClick={() => download(f)} className={`${btn.base} ${btn.secondary} px-3 py-2`}>
                <Download className="h-4 w-4" aria-hidden /> {FORMATS[f].label}
              </button>
            ))}
            <button type="button" onClick={() => window.print()} className={`${btn.base} ${btn.secondary} px-3 py-2`}>
              <Printer className="h-4 w-4" aria-hidden /> Print
            </button>
          </div>
        </div>
      </div>

      <ReportView model={report} />

      <p className="flex items-start gap-2 text-xs text-slate-500 print:hidden">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
        This report is stored entirely inside the link you opened. It was never uploaded to a server, and the part after “#” isn&apos;t sent when the page loads.
      </p>
    </div>
  );
}

function PassphraseGate({ view, onSubmit }: { view: Extract<View, { kind: 'passphrase' }>; onSubmit: (passphrase: string) => void }) {
  const [value, setValue] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value) onSubmit(value);
  };
  return (
    <form onSubmit={submit} className={`${card} mx-auto mt-10 max-w-sm space-y-4 p-6`}>
      <div className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
          <Lock className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">Protected report</h1>
        <p className="text-sm text-slate-500">Enter the passphrase the sender gave you. It is checked here in your browser.</p>
      </div>
      <div>
        <label htmlFor="share-passphrase" className={label}>
          Passphrase
        </label>
        <input
          id="share-passphrase"
          type="password"
          autoFocus
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={Boolean(view.error)}
          aria-describedby={view.error ? 'share-passphrase-error' : undefined}
          className={`${input} ${inputState(Boolean(view.error))}`}
        />
        {view.error && (
          <p id="share-passphrase-error" className="mt-1.5 text-xs text-red-600">
            {view.error}
          </p>
        )}
      </div>
      <button type="submit" disabled={!value || view.busy} className={`${btn.base} ${btn.primary} w-full`}>
        {view.busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {view.busy ? 'Decrypting…' : 'Unlock report'}
      </button>
    </form>
  );
}
