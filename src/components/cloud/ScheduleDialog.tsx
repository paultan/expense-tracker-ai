'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, Info, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { btn, input, inputState, label } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { INTEGRATIONS, INTEGRATION_ORDER, destinationName, formatsFor, isIntegration } from '@/lib/cloud/integrations';
import { FORMATS } from '@/lib/cloud/render';
import { WEEKDAYS, describeRule, upcomingRuns } from '@/lib/cloud/schedule';
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/cloud/templates';
import type { DestinationId, Frequency, ReportFormat, Schedule, ScheduleRule, TemplateId } from '@/lib/cloud/types';
import type { ScheduleDraft } from '@/context/CloudContext';
import { Segmented } from './bits';
import { useCloudDialogs } from './CloudDialogs';

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const DESTINATIONS: DestinationId[] = ['download', 'email', ...INTEGRATION_ORDER];

export function ScheduleDialog({ schedule, prefill }: { schedule?: Schedule; prefill?: Partial<ScheduleDraft> }) {
  const { state, saveSchedule, deleteSchedule } = useCloud();
  const { close } = useCloudDialogs();
  const { toast } = useToast();
  const seed = schedule ?? prefill ?? {};
  const [name, setName] = useState(seed.name ?? 'Weekly backup');
  const [templateId, setTemplateId] = useState<TemplateId>(seed.templateId ?? 'full-ledger');
  const [destination, setDestination] = useState<DestinationId>(seed.destination ?? (state.connections.dropbox ? 'dropbox' : 'download'));
  const [format, setFormat] = useState<ReportFormat>(seed.format ?? 'csv');
  const [rule, setRule] = useState<ScheduleRule>(seed.rule ?? { frequency: 'weekly', time: '09:00', weekday: 1, dayOfMonth: 1 });
  const [recipients, setRecipients] = useState((seed.recipients ?? []).join(', '));
  const [submitted, setSubmitted] = useState(false);

  const formats = formatsFor(destination);
  const effectiveFormat = formats.includes(format) ? format : formats[0];
  const recipientList = recipients.split(/[\s,;]+/).filter(Boolean);
  const recipientsInvalid = destination === 'email' && (recipientList.length === 0 || recipientList.some((r) => !EMAIL.test(r)));
  const notConnected = isIntegration(destination) && !state.connections[destination];
  const upcoming = useMemo(() => upcomingRuns(rule, new Date(), 3), [rule]);
  const patch = (p: Partial<ScheduleRule>) => setRule((r) => ({ ...r, ...p }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!name.trim() || recipientsInvalid) return;
    saveSchedule({
      id: schedule?.id,
      name: name.trim(),
      templateId,
      format: effectiveFormat,
      destination,
      rule,
      enabled: schedule?.enabled ?? true,
      recipients: destination === 'email' ? recipientList : undefined,
    });
    toast(schedule ? 'Automation updated' : `Automation created — next run ${upcoming[0].toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`);
    close();
  };

  return (
    <Modal open onClose={close} title={schedule ? 'Edit automation' : 'New automation'} description="Recurring exports that run in the background." size="lg">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="sched-name" className={label}>
            Name
          </label>
          <input id="sched-name" data-autofocus value={name} onChange={(e) => setName(e.target.value)} className={`${input} ${inputState(submitted && !name.trim())}`} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="sched-template" className={label}>
              Template
            </label>
            <select id="sched-template" value={templateId} onChange={(e) => setTemplateId(e.target.value as TemplateId)} className={`${input} ${inputState(false)}`}>
              {TEMPLATE_ORDER.map((id) => (
                <option key={id} value={id}>
                  {TEMPLATES[id].name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sched-dest" className={label}>
              Destination
            </label>
            <select id="sched-dest" value={destination} onChange={(e) => setDestination(e.target.value as DestinationId)} className={`${input} ${inputState(false)}`}>
              {DESTINATIONS.map((d) => (
                <option key={d} value={d}>
                  {destinationName(d)}
                  {isIntegration(d) && !state.connections[d] ? ' (not connected)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sched-format" className={label}>
              Format
            </label>
            <select id="sched-format" value={effectiveFormat} onChange={(e) => setFormat(e.target.value as ReportFormat)} disabled={formats.length < 2} className={`${input} ${inputState(false)}`}>
              {formats.map((f) => (
                <option key={f} value={f}>
                  {FORMATS[f].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {notConnected && isIntegration(destination) && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {INTEGRATIONS[destination].name} isn&apos;t connected yet. Runs will fail until you connect it from the Export Hub.
          </p>
        )}

        {destination === 'email' && (
          <div>
            <label htmlFor="sched-recipients" className={label}>
              Recipients
            </label>
            <input
              id="sched-recipients"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              placeholder="name@example.com, another@example.com"
              className={`${input} ${inputState(submitted && recipientsInvalid)}`}
            />
            {submitted && recipientsInvalid && <p className="mt-1.5 text-xs text-red-600">Enter one or more valid email addresses, separated by commas.</p>}
          </div>
        )}

        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <Segmented<Frequency>
            label="Frequency"
            value={rule.frequency}
            onChange={(frequency) => patch({ frequency })}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {rule.frequency === 'weekly' && (
              <div>
                <label htmlFor="sched-weekday" className={label}>
                  Day
                </label>
                <select id="sched-weekday" value={rule.weekday} onChange={(e) => patch({ weekday: Number(e.target.value) })} className={`${input} ${inputState(false)}`}>
                  {WEEKDAYS.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {rule.frequency === 'monthly' && (
              <div>
                <label htmlFor="sched-dom" className={label}>
                  Day of month
                </label>
                <select id="sched-dom" value={rule.dayOfMonth} onChange={(e) => patch({ dayOfMonth: Number(e.target.value) })} className={`${input} ${inputState(false)}`}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="sched-time" className={label}>
                Time
              </label>
              <input id="sched-time" type="time" value={rule.time} onChange={(e) => e.target.value && patch({ time: e.target.value })} className={`${input} ${inputState(false)}`} />
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
            <div>
              <div className="font-medium">{describeRule(rule)}</div>
              <div className="text-xs text-slate-500">
                Next: {upcoming.map((d) => d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })).join(' · ')}
              </div>
            </div>
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Automations run while Expense Tracker is open in any tab; a missed run catches up once when you return.
            {templateId === 'monthly-summary' && ' Monthly Summary covers the previous full month.'}
          </span>
        </p>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-between">
          <div>
            {schedule && (
              <button
                type="button"
                onClick={() => {
                  deleteSchedule(schedule.id);
                  toast('Automation deleted');
                  close();
                }}
                className={`${btn.base} text-red-600 hover:bg-red-50`}
              >
                <Trash2 className="h-4 w-4" aria-hidden /> Delete
              </button>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={close} className={`${btn.base} ${btn.secondary}`}>
              Cancel
            </button>
            <button type="submit" className={`${btn.base} ${btn.primary}`}>
              {schedule ? 'Save changes' : 'Create automation'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
