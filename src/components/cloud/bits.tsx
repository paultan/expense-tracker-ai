'use client';

import { BookOpen, Cloud, Download, FileSpreadsheet, HardDrive, Hash, Link2, Mail, Package, type LucideIcon } from 'lucide-react';
import { INTEGRATIONS, isIntegration } from '@/lib/cloud/integrations';
import type { DestinationId } from '@/lib/cloud/types';

const ICONS: Record<DestinationId, LucideIcon> = {
  'google-sheets': FileSpreadsheet,
  'google-drive': HardDrive,
  dropbox: Package,
  onedrive: Cloud,
  notion: BookOpen,
  slack: Hash,
  download: Download,
  email: Mail,
  link: Link2,
};

const BUILTIN_COLORS: Record<'download' | 'email' | 'link', string> = { download: '#475569', email: '#e11d48', link: '#7c3aed' };

/** Generic icon on a brand-tinted tile. Not a vendor logo. */
export function DestinationIcon({ id, size = 'md' }: { id: DestinationId; size?: 'sm' | 'md' | 'lg' }) {
  const Icon = ICONS[id];
  const color = isIntegration(id) ? INTEGRATIONS[id].color : BUILTIN_COLORS[id];
  const box = size === 'sm' ? 'h-7 w-7 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-9 w-9 rounded-xl';
  const icon = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-[18px] w-[18px]';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center text-white shadow-sm ${box}`} style={{ backgroundColor: color }} aria-hidden>
      <Icon className={icon} />
    </span>
  );
}

export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span
      title="This integration is simulated in this build — no data leaves your browser."
      className={`inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 ring-1 ring-inset ring-amber-200 ${className}`}
    >
      Simulated
    </span>
  );
}

export function StatusDot({ tone, pulse = false }: { tone: 'green' | 'amber' | 'red' | 'blue' | 'slate'; pulse?: boolean }) {
  const color = { green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', blue: 'bg-brand-500', slate: 'bg-slate-400' }[tone];
  return (
    <span className="relative inline-flex h-2 w-2" aria-hidden>
      {pulse && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${color}`} />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
    </span>
  );
}

/** Segmented control used across cloud dialogs. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
