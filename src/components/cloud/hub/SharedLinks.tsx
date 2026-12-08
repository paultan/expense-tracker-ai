'use client';

import { useState } from 'react';
import { Copy, ExternalLink, Link2, Lock, QrCode as QrIcon, Trash2 } from 'lucide-react';
import { btn, card } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { formatDateTime, relativeTime } from '@/lib/cloud/time';
import { StatusDot } from '../bits';
import { useCloudDialogs } from '../CloudDialogs';
import { QrCode } from '../QrCode';

export function SharedLinks() {
  const { state, removeShare } = useCloud();
  const { open } = useCloudDialogs();
  const { toast } = useToast();
  const [qrFor, setQrFor] = useState<string | null>(null);
  const now = new Date();

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch {
      toast('Clipboard access was blocked by the browser.', { kind: 'error' });
    }
  };

  if (state.shares.length === 0) {
    return (
      <section className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
        <Link2 className="h-8 w-8 text-slate-300" aria-hidden />
        <p className="mt-3 text-sm font-medium text-slate-700">No shared links yet</p>
        <p className="mt-1 max-w-sm text-xs text-slate-500">Links carry the report inside the URL, so they work without uploading your data. Add a passphrase for end-to-end encryption.</p>
        <button type="button" onClick={() => open({ type: 'compose', templateId: 'monthly-summary', destination: 'link' })} className={`${btn.base} ${btn.primary} mt-5`}>
          <Link2 className="h-4 w-4" aria-hidden /> Share a monthly summary
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-3" aria-label="Shared links">
      <p className="text-xs text-slate-500">
        Removing a link only hides it here: anyone who has the link can open it until it expires, because the report travels inside the link.
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {state.shares.map((s) => {
          const expired = s.expiresAt !== null && new Date(s.expiresAt) <= now;
          return (
            <li key={s.id} className={`${card} p-4`}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span className="truncate">
                      {s.title} · {s.period}
                    </span>
                    {s.encrypted && <Lock className="h-3.5 w-3.5 shrink-0 text-violet-600" aria-label="Passphrase protected" />}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <StatusDot tone={expired ? 'slate' : 'green'} />
                    {expired ? `Expired ${relativeTime(s.expiresAt!)}` : s.expiresAt ? `Active · expires ${relativeTime(s.expiresAt)}` : 'Active · never expires'}
                    <span title={formatDateTime(s.createdAt)}>· created {relativeTime(s.createdAt)}</span>
                  </div>
                  <div className="mt-2 truncate rounded-lg bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-500">{s.url}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                <button type="button" onClick={() => copy(s.url)} className={`${btn.base} ${btn.ghost} px-2.5 py-1.5 text-xs`}>
                  <Copy className="h-3.5 w-3.5" aria-hidden /> Copy
                </button>
                <button type="button" onClick={() => setQrFor(qrFor === s.id ? null : s.id)} aria-expanded={qrFor === s.id} className={`${btn.base} ${btn.ghost} px-2.5 py-1.5 text-xs`}>
                  <QrIcon className="h-3.5 w-3.5" aria-hidden /> QR code
                </button>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className={`${btn.base} ${btn.ghost} px-2.5 py-1.5 text-xs`}>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open
                </a>
                <button type="button" onClick={() => removeShare(s.id)} className={`${btn.base} ${btn.ghost} ml-auto px-2.5 py-1.5 text-xs text-slate-500`} aria-label={`Remove ${s.title} from list`}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
              {qrFor === s.id && (
                <div className="mt-3 flex justify-center border-t border-slate-100 pt-3">
                  <QrCode value={s.url} fileName={`${s.title}-${s.period}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
