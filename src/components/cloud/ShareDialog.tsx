'use client';

import { useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink, Eye, EyeOff, Loader2, Lock, Share2, ShieldCheck, Users } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { btn, input, inputState, label } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { generateId } from '@/lib/storage';
import { encodeShare, shareUrl } from '@/lib/cloud/share';
import { TEMPLATES } from '@/lib/cloud/templates';
import { byteLength } from '@/lib/cloud/render';
import { formatDateTime } from '@/lib/cloud/time';
import type { JobSpec } from '@/lib/cloud/types';
import { Segmented } from './bits';
import { useCloudDialogs } from './CloudDialogs';
import { QrCode } from './QrCode';
import { useReport } from './useReport';

type Expiry = '1d' | '7d' | '30d' | 'never';
const EXPIRY_MS: Record<Expiry, number | null> = { '1d': 864e5, '7d': 7 * 864e5, '30d': 30 * 864e5, never: null };
const MIN_PASSPHRASE = 6;

export function ShareDialog({ spec }: { spec: JobSpec }) {
  const { addShare } = useCloud();
  const { open, close } = useCloudDialogs();
  const { toast } = useToast();
  const model = useReport(spec.templateId, spec.params);
  const def = TEMPLATES[spec.templateId];

  const [expiry, setExpiry] = useState<Expiry>('7d');
  const [protect, setProtect] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [reveal, setReveal] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; expiresAt: string | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const passInvalid = protect && passphrase.length < MIN_PASSPHRASE;

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (passInvalid) return;
    setBusy(true);
    try {
      const now = new Date();
      const ms = EXPIRY_MS[expiry];
      const expiresAt = ms === null ? null : new Date(now.getTime() + ms).toISOString();
      const token = await encodeShare({ v: 1, report: model, createdAt: now.toISOString(), expiresAt, note: note.trim() || undefined }, protect ? passphrase : undefined);
      const url = shareUrl(window.location.origin, token);
      addShare(
        { id: generateId(), createdAt: now.toISOString(), expiresAt, title: model.title, period: model.period, templateId: spec.templateId, url, encrypted: protect },
        { ...spec, destination: 'link' },
        byteLength(url),
        model.recordCount,
      );
      setResult({ url, expiresAt });
    } catch (err) {
      console.error(err);
      toast('Could not create the link in this browser.', { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast('Clipboard access was blocked — select the link and copy it manually.', { kind: 'error' });
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <Modal open onClose={busy ? () => undefined : close} title={result ? 'Link ready' : 'Create share link'} description={`${model.title} · ${model.period}`} size="lg">
      {!result ? (
        <form onSubmit={create} className="space-y-5">
          <div className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${def.containsTransactions ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-900'}`}>
            {def.containsTransactions ? <Users className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
            <p>
              {def.containsTransactions
                ? `This link will contain all ${model.recordCount} expenses with descriptions. Add a passphrase if it could be forwarded.`
                : 'Totals and highlights only. Your full expense list stays on this device.'}
            </p>
          </div>

          <div>
            <span className={label}>Link expires</span>
            <Segmented
              label="Expiry"
              value={expiry}
              onChange={setExpiry}
              options={[
                { value: '1d', label: '24 hours' },
                { value: '7d', label: '7 days' },
                { value: '30d', label: '30 days' },
                { value: 'never', label: 'Never' },
              ]}
            />
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={protect} onChange={(e) => setProtect(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600" data-autofocus />
              <span className="text-sm">
                <span className="flex items-center gap-1.5 font-medium text-slate-900">
                  <Lock className="h-3.5 w-3.5" aria-hidden /> Protect with a passphrase
                </span>
                <span className="text-slate-500">The report is encrypted in your browser (AES-256). Send the passphrase separately.</span>
              </span>
            </label>
            {protect && (
              <div className="mt-3">
                <label htmlFor="share-pass" className="sr-only">
                  Passphrase
                </label>
                <div className="relative">
                  <input
                    id="share-pass"
                    type={reveal ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder={`At least ${MIN_PASSPHRASE} characters`}
                    aria-invalid={passInvalid && passphrase.length > 0}
                    className={`${input} ${inputState(passInvalid && passphrase.length > 0)} pr-10`}
                  />
                  <button type="button" onClick={() => setReveal((r) => !r)} className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600" aria-label={reveal ? 'Hide passphrase' : 'Show passphrase'}>
                    {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="share-note" className={label}>
              Note for the recipient <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input id="share-note" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. November numbers for our budget check-in" className={`${input} ${inputState(false)}`} />
          </div>

          <div className="flex justify-between gap-3 border-t border-slate-100 pt-5">
            <button type="button" onClick={() => open({ type: 'compose', templateId: spec.templateId, params: spec.params, destination: 'link' })} className={`${btn.base} ${btn.ghost}`}>
              Back
            </button>
            <button type="submit" disabled={busy || passInvalid} className={`${btn.base} ${btn.primary}`}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              {busy ? (protect ? 'Encrypting…' : 'Packing report…') : 'Create link'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <QrCode value={result.url} fileName={`${model.title}-${model.period}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')} />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <label htmlFor="share-url" className={label}>
                  Share link
                </label>
                <div className="flex gap-2">
                  <input id="share-url" readOnly value={result.url} onFocus={(e) => e.currentTarget.select()} className={`${input} ${inputState(false)} font-mono text-xs`} />
                  <button type="button" onClick={copy} data-autofocus className={`${btn.base} ${btn.primary} shrink-0`}>
                    {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <ul className="space-y-1.5 text-sm text-slate-600">
                <li>• {result.expiresAt ? `Expires ${formatDateTime(result.expiresAt)}` : 'Never expires'}</li>
                {protect && <li>• Passphrase required to open — share it through a different channel</li>}
                <li>• The report lives inside the link itself; nothing was uploaded to a server.</li>
              </ul>
              <div className="flex flex-wrap gap-2">
                <a href={result.url} target="_blank" rel="noopener noreferrer" className={`${btn.base} ${btn.secondary}`}>
                  <ExternalLink className="h-4 w-4" aria-hidden /> Open preview
                </a>
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={() => navigator.share({ title: `${model.title} — ${model.period}`, url: result.url }).catch(() => undefined)}
                    className={`${btn.base} ${btn.secondary}`}
                  >
                    <Share2 className="h-4 w-4" aria-hidden /> Share…
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button type="button" onClick={close} className={`${btn.base} ${btn.secondary}`}>
              Done
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
