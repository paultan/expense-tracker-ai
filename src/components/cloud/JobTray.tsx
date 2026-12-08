'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Loader2, X } from 'lucide-react';
import { useCloud } from '@/context/CloudContext';
import { DestinationIcon } from './bits';

/** Drive-style background activity panel; appears while exports run. */
export function JobTray() {
  const { jobs, dismissJob } = useCloud();
  const [collapsed, setCollapsed] = useState(false);
  if (jobs.length === 0) return null;

  const running = jobs.filter((j) => j.status === 'running').length;
  const failed = jobs.filter((j) => j.status === 'failed').length;
  const heading = running ? `${running} export${running === 1 ? '' : 's'} in progress` : failed ? `${failed} export${failed === 1 ? '' : 's'} failed` : 'Exports complete';

  return (
    <section
      aria-label="Background exports"
      className="fixed bottom-4 left-4 z-40 w-[min(22rem,calc(100vw-6rem))] animate-slide-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
    >
      <header className="flex items-center gap-2 bg-slate-900 px-4 py-2.5 text-sm text-white">
        {running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : failed ? <AlertCircle className="h-4 w-4 text-red-300" aria-hidden /> : <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden />}
        <span className="flex-1 font-medium" aria-live="polite">
          {heading}
        </span>
        <button type="button" onClick={() => setCollapsed((c) => !c)} className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white" aria-label={collapsed ? 'Expand' : 'Collapse'} aria-expanded={!collapsed}>
          <ChevronDown className={`h-4 w-4 transition ${collapsed ? 'rotate-180' : ''}`} />
        </button>
        {!running && (
          <button type="button" onClick={() => jobs.forEach((j) => dismissJob(j.id))} className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        )}
      </header>
      {!collapsed && (
        <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
          {jobs.map((j) => (
            <li key={j.id} className="flex items-center gap-3 px-4 py-3" data-job-status={j.status}>
              <DestinationIcon id={j.spec.destination} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-900">{j.title}</div>
                <div className={`truncate text-xs ${j.status === 'failed' ? 'text-red-600' : 'text-slate-500'}`}>
                  {j.status === 'failed' ? j.error : `${j.stage} · ${j.destinationLabel}`}
                </div>
                {j.status === 'running' && (
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(j.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={j.title}>
                    <div className="h-full rounded-full bg-brand-500 transition-[width] duration-150" style={{ width: `${Math.round(j.progress * 100)}%` }} />
                  </div>
                )}
              </div>
              {j.status === 'done' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" aria-label="Done" />}
              {j.status === 'failed' && (
                <button type="button" onClick={() => dismissJob(j.id)} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Dismiss">
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
