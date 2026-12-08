'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeftRight, Check, Loader2, Wallet } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { btn, input, inputState, label } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { INTEGRATIONS } from '@/lib/cloud/integrations';
import type { IntegrationId } from '@/lib/cloud/types';
import { DemoBadge, DestinationIcon } from './bits';
import { useCloudDialogs, type CloudDialog } from './CloudDialogs';

type Step = 'account' | 'consent' | 'connecting';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A simulated OAuth hand-off: account → consent screen → token exchange. */
export function ConnectDialog({ integration, resume }: { integration: IntegrationId; resume?: CloudDialog }) {
  const def = INTEGRATIONS[integration];
  const { connect } = useCloud();
  const { open, close } = useCloudDialogs();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>('account');
  const [account, setAccount] = useState('');
  const [touched, setTouched] = useState(false);
  const valid = EMAIL.test(account.trim());

  const back = () => (resume ? open(resume) : close());

  useEffect(() => {
    if (step !== 'connecting') return;
    const t = setTimeout(() => {
      connect(integration, account.trim());
      toast(`Connected ${def.name} (simulated)`);
      back();
    }, 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (valid) setStep('consent');
  };

  return (
    <Modal open onClose={step === 'connecting' ? () => undefined : back} title={`Connect ${def.name}`} size="md">
      <div className="mb-5 flex items-center justify-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
          <Wallet className="h-6 w-6" aria-hidden />
        </span>
        <ArrowLeftRight className="h-5 w-5 text-slate-300" aria-hidden />
        <DestinationIcon id={integration} size="lg" />
      </div>

      {step === 'account' && (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="text-center">
            <p className="font-semibold text-slate-900">Sign in to {def.vendor}</p>
            <p className="mt-1 text-sm text-slate-500">{def.description}</p>
          </div>
          <div>
            <label htmlFor="connect-account" className={label}>
              {def.vendor} account email
            </label>
            <input
              id="connect-account"
              type="email"
              data-autofocus
              autoComplete="off"
              placeholder="name@example.com"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              onBlur={() => setTouched(true)}
              aria-invalid={touched && !valid}
              className={`${input} ${inputState(touched && !valid)}`}
            />
            {touched && !valid && <p className="mt-1.5 text-xs text-red-600">Enter an email address to label this connection.</p>}
          </div>
          <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
            <DemoBadge className="mt-px" />
            <span>No real sign-in happens and nothing is sent anywhere. The email is only used as a label.</span>
          </p>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={back} className={`${btn.base} ${btn.secondary}`}>
              Cancel
            </button>
            <button type="submit" className={`${btn.base} ${btn.primary}`}>
              Continue
            </button>
          </div>
        </form>
      )}

      {step === 'consent' && (
        <div className="space-y-4">
          <div className="text-center">
            <p className="font-semibold text-slate-900">Expense Tracker wants to access your {def.name}</p>
            <p className="mt-1 text-sm text-slate-500">Signed in as {account.trim()}</p>
          </div>
          <ul className="space-y-2 rounded-xl border border-slate-200 p-4">
            {def.scopes.map((s) => (
              <li key={s} className="flex items-start gap-2.5 text-sm text-slate-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                {s}
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">
            Files go to <span className="font-medium text-slate-700">{def.defaultTarget}</span>. You can disconnect at any time.
          </p>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setStep('account')} className={`${btn.base} ${btn.secondary}`}>
              Back
            </button>
            <button type="button" data-autofocus onClick={() => setStep('connecting')} className={`${btn.base} ${btn.primary}`}>
              Allow access
            </button>
          </div>
        </div>
      )}

      {step === 'connecting' && (
        <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden />
          <p className="font-medium text-slate-900">Connecting to {def.name}…</p>
          <p className="text-sm text-slate-500">Exchanging tokens and creating {def.defaultTarget}</p>
        </div>
      )}
    </Modal>
  );
}
