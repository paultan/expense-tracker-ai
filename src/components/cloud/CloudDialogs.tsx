'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { DestinationId, IntegrationId, JobSpec, Schedule, TemplateId } from '@/lib/cloud/types';
import type { ScheduleDraft } from '@/context/CloudContext';
import dynamic from 'next/dynamic';
import { JobTray } from './JobTray';

// Dialogs are code-split: their code (QR encoder, crypto, previews) loads on first open.
const ComposerDialog = dynamic(() => import('./ComposerDialog').then((m) => m.ComposerDialog), { ssr: false });
const ConnectDialog = dynamic(() => import('./ConnectDialog').then((m) => m.ConnectDialog), { ssr: false });
const EmailDialog = dynamic(() => import('./EmailDialog').then((m) => m.EmailDialog), { ssr: false });
const ScheduleDialog = dynamic(() => import('./ScheduleDialog').then((m) => m.ScheduleDialog), { ssr: false });
const ShareDialog = dynamic(() => import('./ShareDialog').then((m) => m.ShareDialog), { ssr: false });
const SheetsDialog = dynamic(() => import('./SheetsDialog').then((m) => m.SheetsDialog), { ssr: false });

export type CloudDialog =
  | { type: 'compose'; templateId?: TemplateId; destination?: DestinationId; params?: JobSpec['params']; format?: JobSpec['format'] }
  | { type: 'email'; spec: JobSpec }
  | { type: 'sheets'; spec: JobSpec }
  | { type: 'share'; spec: JobSpec }
  | { type: 'connect'; integration: IntegrationId; resume?: CloudDialog }
  | { type: 'schedule'; schedule?: Schedule; prefill?: Partial<ScheduleDraft> };

interface CloudDialogsValue {
  open: (dialog: CloudDialog) => void;
  close: () => void;
}

const Ctx = createContext<CloudDialogsValue | null>(null);

/** Hosts every cloud dialog (one at a time) plus the background job tray. */
export function CloudDialogsProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<CloudDialog | null>(null);
  const close = useCallback(() => setDialog(null), []);
  const value = useMemo(() => ({ open: setDialog, close }), [close]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {dialog?.type === 'compose' && <ComposerDialog key="compose" initial={dialog} />}
      {dialog?.type === 'email' && <EmailDialog spec={dialog.spec} />}
      {dialog?.type === 'sheets' && <SheetsDialog spec={dialog.spec} />}
      {dialog?.type === 'share' && <ShareDialog spec={dialog.spec} />}
      {dialog?.type === 'connect' && <ConnectDialog integration={dialog.integration} resume={dialog.resume} />}
      {dialog?.type === 'schedule' && <ScheduleDialog schedule={dialog.schedule} prefill={dialog.prefill} />}
      <JobTray />
    </Ctx.Provider>
  );
}

export function useCloudDialogs(): CloudDialogsValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCloudDialogs must be used inside <CloudDialogsProvider>');
  return ctx;
}
