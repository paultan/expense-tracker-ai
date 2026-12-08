'use client';

import type { ReactNode } from 'react';
import { CalendarRange, Check, FileJson, FileSpreadsheet, FileText, FolderDown, Tags, type LucideIcon } from 'lucide-react';
import { CATEGORIES, type Category } from '@/types/expense';
import { CATEGORY_META } from '@/lib/categories';
import { EXPORTERS, EXPORT_FORMATS, RANGE_PRESETS, SORT_OPTIONS, type ExportFormat, type ExportSort } from '@/lib/export';
import { input, inputState, label as labelCls } from '@/components/ui/styles';
import type { ExportForm } from './useExportForm';

const FORMAT_ICONS: Record<ExportFormat, LucideIcon> = {
  csv: FileSpreadsheet,
  json: FileJson,
  pdf: FileText,
};

function Section({ icon: Icon, title, aside, children }: { icon: LucideIcon; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Icon className="h-4 w-4 text-slate-400" aria-hidden />
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function FormatPicker({ value, onChange, disabled }: { value: ExportFormat; onChange: (f: ExportFormat) => void; disabled: boolean }) {
  return (
    <div role="radiogroup" aria-label="File format" className="grid grid-cols-3 gap-2">
      {EXPORT_FORMATS.map((f) => {
        const Icon = FORMAT_ICONS[f];
        const exporter = EXPORTERS[f];
        const selected = value === f;
        return (
          <label
            key={f}
            className={`relative flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
              selected ? 'border-brand-500 bg-brand-50/60 shadow-sm' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
          >
            <input
              type="radio"
              name="export-format"
              value={f}
              checked={selected}
              onChange={() => onChange(f)}
              disabled={disabled}
              className="sr-only"
              {...(selected ? { 'data-autofocus': true } : {})}
            />
            <span className="flex items-center justify-between">
              <Icon className={`h-5 w-5 ${selected ? 'text-brand-600' : 'text-slate-400'}`} aria-hidden />
              {selected && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-white">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
              )}
            </span>
            <span className="text-sm font-semibold text-slate-900">{exporter.label}</span>
            <span className="text-xs leading-snug text-slate-500">{exporter.description}</span>
          </label>
        );
      })}
    </div>
  );
}

function RangeFields({ form, disabled }: { form: ExportForm; disabled: boolean }) {
  const { state, setPreset, setStartDate, setEndDate } = form;
  const rangeInvalid = Boolean(state.startDate && state.endDate && state.startDate > state.endDate);
  return (
    <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Date range presets">
        {RANGE_PRESETS.map((p) => {
          const active = state.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => setPreset(p.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition disabled:opacity-60 ${
                active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="export-start" className={labelCls}>
            From
          </label>
          <input
            id="export-start"
            type="date"
            value={state.startDate}
            max={state.endDate || undefined}
            disabled={disabled}
            onChange={(e) => setStartDate(e.target.value)}
            aria-invalid={rangeInvalid}
            aria-describedby={rangeInvalid ? 'export-range-error' : undefined}
            className={`${input} ${inputState(rangeInvalid)}`}
          />
        </div>
        <div>
          <label htmlFor="export-end" className={labelCls}>
            To
          </label>
          <input
            id="export-end"
            type="date"
            value={state.endDate}
            min={state.startDate || undefined}
            disabled={disabled}
            onChange={(e) => setEndDate(e.target.value)}
            aria-invalid={rangeInvalid}
            aria-describedby={rangeInvalid ? 'export-range-error' : undefined}
            className={`${input} ${inputState(rangeInvalid)}`}
          />
        </div>
      </div>
      {rangeInvalid ? (
        <p id="export-range-error" className="text-xs text-red-600">
          The start date must be on or before the end date.
        </p>
      ) : (
        <p className="text-xs text-slate-500">Leave a date empty for an open-ended range.</p>
      )}
    </>
  );
}

function CategoryChips({ form, disabled }: { form: ExportForm; disabled: boolean }) {
  const { state, categoryCounts, toggleCategory } = form;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Categories to include">
      {CATEGORIES.map((c: Category) => {
        const { icon: Icon, color } = CATEGORY_META[c];
        const on = state.categories.includes(c);
        const count = categoryCounts[c];
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => toggleCategory(c)}
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition disabled:opacity-60 ${
              on ? 'border-slate-300 bg-white text-slate-900 shadow-sm' : 'border-dashed border-slate-200 bg-slate-50 text-slate-400'
            }`}
          >
            <Icon className="h-4 w-4" style={{ color: on ? color : undefined }} aria-hidden />
            <span className={on ? 'font-medium' : 'line-through decoration-slate-300'}>{c}</span>
            <span
              className={`rounded-md px-1.5 text-xs tabular-nums ${on ? 'bg-slate-100 text-slate-600' : 'bg-transparent text-slate-400'}`}
              aria-label={`${count} in range`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function FileFields({ form, disabled }: { form: ExportForm; disabled: boolean }) {
  const { state, baseName, exporter, filename, setFilename, setSort } = form;
  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="export-filename" className={labelCls}>
            File name
          </label>
          {state.filename !== null && (
            <button type="button" onClick={() => setFilename(null)} disabled={disabled} className="text-xs font-medium text-brand-600 hover:underline">
              Use suggested
            </button>
          )}
        </div>
        <div className="flex rounded-lg shadow-sm">
          <input
            id="export-filename"
            type="text"
            value={baseName}
            disabled={disabled}
            onChange={(e) => setFilename(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            className={`${input} ${inputState(false)} rounded-r-none shadow-none`}
          />
          <span className="inline-flex items-center rounded-r-lg border border-l-0 border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-500">
            .{exporter.extension}
          </span>
        </div>
        <p className="mt-1.5 truncate text-xs text-slate-500" title={filename}>
          Saves as <span className="font-mono text-slate-700">{filename}</span>
        </p>
      </div>
      <div>
        <label htmlFor="export-sort" className={labelCls}>
          Sort rows by
        </label>
        <select
          id="export-sort"
          value={state.sort}
          disabled={disabled}
          onChange={(e) => setSort(e.target.value as ExportSort)}
          className={`${input} ${inputState(false)}`}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function ExportOptions({ form, disabled }: { form: ExportForm; disabled: boolean }) {
  const allOn = form.state.categories.length === CATEGORIES.length;
  const linkCls = 'text-xs font-medium text-brand-600 hover:underline disabled:text-slate-300 disabled:no-underline';
  return (
    <div className="space-y-7">
      <Section icon={FileText} title="Format">
        <FormatPicker value={form.state.format} onChange={form.setFormat} disabled={disabled} />
      </Section>

      <Section icon={CalendarRange} title="Date range">
        <RangeFields form={form} disabled={disabled} />
      </Section>

      <Section
        icon={Tags}
        title="Categories"
        aside={
          <div className="flex gap-3">
            <button type="button" className={linkCls} disabled={disabled || allOn} onClick={() => form.setCategories([...CATEGORIES])}>
              Select all
            </button>
            <button
              type="button"
              className={linkCls}
              disabled={disabled || form.state.categories.length === 0}
              onClick={() => form.setCategories([])}
            >
              Clear
            </button>
          </div>
        }
      >
        <CategoryChips form={form} disabled={disabled} />
        {form.state.categories.length === 0 && <p className="text-xs text-red-600">Select at least one category.</p>}
      </Section>

      <Section icon={FolderDown} title="File">
        <FileFields form={form} disabled={disabled} />
      </Section>
    </div>
  );
}
