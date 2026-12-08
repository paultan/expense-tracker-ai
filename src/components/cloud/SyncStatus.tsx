'use client';

import Link from 'next/link';
import { AlertTriangle, CloudOff, CloudUpload, Loader2, type LucideIcon } from 'lucide-react';
import { useCloud, type SyncInfo } from '@/context/CloudContext';
import { relativeTime } from '@/lib/cloud/time';
import { StatusDot } from './bits';

export function describeSync(sync: SyncInfo): { label: string; detail: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'slate'; icon: LucideIcon } {
  const since = sync.lastBackupAt ? `Last backup ${relativeTime(sync.lastBackupAt)}` : 'No off-device backup yet';
  switch (sync.status) {
    case 'syncing':
      return { label: 'Syncing…', detail: 'Exports are running in the background', tone: 'blue', icon: Loader2 };
    case 'error':
      return { label: 'Backup failed', detail: `${since}. The latest automated backup failed.`, tone: 'red', icon: AlertTriangle };
    case 'never':
      return { label: 'Not backed up', detail: since, tone: 'slate', icon: CloudOff };
    case 'stale':
      return {
        label: `${sync.pendingChanges} unsynced`,
        detail: `${since} · ${sync.pendingChanges} expense${sync.pendingChanges === 1 ? '' : 's'} added or edited since`,
        tone: 'amber',
        icon: CloudUpload,
      };
    default:
      return { label: 'Backed up', detail: since, tone: 'green', icon: CloudUpload };
  }
}

/** Compact navbar indicator linking to the Export Hub. */
export function SyncStatus() {
  const { sync, hydrated } = useCloud();
  if (!hydrated) return null;
  const d = describeSync(sync);
  const Icon = d.icon;
  return (
    <Link
      href="/exports"
      title={d.detail}
      aria-label={`Sync status: ${d.label}. ${d.detail}`}
      className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
    >
      <Icon className={`h-3.5 w-3.5 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} aria-hidden />
      <span className="hidden md:inline">{d.label}</span>
      <StatusDot tone={d.tone} pulse={sync.status === 'syncing'} />
    </Link>
  );
}
