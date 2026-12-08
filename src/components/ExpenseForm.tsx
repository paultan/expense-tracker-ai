'use client';

import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { CATEGORIES, type Expense, type ExpenseInput } from '@/types/expense';
import { CATEGORY_META } from '@/lib/categories';
import { todayKey } from '@/lib/format';
import {
  MAX_DESCRIPTION,
  toExpenseInput,
  validateExpense,
  type ExpenseFormErrors,
  type ExpenseFormValues,
} from '@/lib/validation';
import { btn, input, inputState, label } from './ui/styles';

interface ExpenseFormProps {
  initial?: Expense;
  onSubmit: (input: ExpenseInput) => Promise<void> | void;
  onCancel: () => void;
}

export function ExpenseForm({ initial, onSubmit, onCancel }: ExpenseFormProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() => ({
    date: initial?.date ?? todayKey(),
    amount: initial ? initial.amount.toFixed(2) : '',
    category: initial?.category ?? '',
    description: initial?.description ?? '',
  }));
  const [errors, setErrors] = useState<ExpenseFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof ExpenseFormValues, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = <K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    // Live re-validation once a field has been touched.
    if (touched[key]) setErrors(validateExpense(next));
  };

  const blur = (key: keyof ExpenseFormValues) => {
    setTouched((t) => ({ ...t, [key]: true }));
    setErrors(validateExpense(values));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateExpense(values);
    setErrors(found);
    setTouched({ date: true, amount: true, category: true, description: true });
    if (Object.keys(found).length) {
      document.getElementById(`expense-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(toExpenseInput(values));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  const err = (key: keyof ExpenseFormValues) => (touched[key] ? errors[key] : undefined);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="expense-amount" className={label}>
            Amount
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">$</span>
            <input
              id="expense-amount"
              data-autofocus
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={values.amount}
              onChange={(e) => set('amount', e.target.value)}
              onBlur={() => blur('amount')}
              aria-invalid={!!err('amount')}
              aria-describedby={err('amount') ? 'expense-amount-error' : undefined}
              className={`${input} ${inputState(!!err('amount'))} pl-7 tabular-nums`}
            />
          </div>
          {err('amount') && <FieldError id="expense-amount-error">{err('amount')}</FieldError>}
        </div>

        <div>
          <label htmlFor="expense-date" className={label}>
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            max={todayKey()}
            value={values.date}
            onChange={(e) => set('date', e.target.value)}
            onBlur={() => blur('date')}
            aria-invalid={!!err('date')}
            aria-describedby={err('date') ? 'expense-date-error' : undefined}
            className={`${input} ${inputState(!!err('date'))}`}
          />
          {err('date') && <FieldError id="expense-date-error">{err('date')}</FieldError>}
        </div>
      </div>

      <fieldset>
        <legend className={label}>Category</legend>
        <div id="expense-category" tabIndex={-1} className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_META[c].icon;
            const selected = values.category === c;
            return (
              <label
                key={c}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
                  selected
                    ? 'border-brand-500 bg-brand-50 text-brand-800'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={selected}
                  onChange={() => {
                    setTouched((t) => ({ ...t, category: true }));
                    const next = { ...values, category: c };
                    setValues(next);
                    setErrors(validateExpense(next));
                  }}
                  className="sr-only"
                />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_META[c].color }} aria-hidden />
                <Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
                <span className="truncate">{c}</span>
              </label>
            );
          })}
        </div>
        {err('category') && <FieldError>{err('category')}</FieldError>}
      </fieldset>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="expense-description" className={label}>
            Description
          </label>
          <span className={`text-xs tabular-nums ${values.description.length > MAX_DESCRIPTION ? 'text-red-600' : 'text-slate-400'}`}>
            {values.description.length}/{MAX_DESCRIPTION}
          </span>
        </div>
        <input
          id="expense-description"
          placeholder="e.g. Weekly groceries"
          value={values.description}
          onChange={(e) => set('description', e.target.value)}
          onBlur={() => blur('description')}
          aria-invalid={!!err('description')}
          aria-describedby={err('description') ? 'expense-description-error' : undefined}
          className={`${input} ${inputState(!!err('description'))}`}
        />
        {err('description') && <FieldError id="expense-description-error">{err('description')}</FieldError>}
      </div>

      {submitError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {submitError}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={`${btn.base} ${btn.secondary}`}>
          Cancel
        </button>
        <button type="submit" disabled={submitting} className={`${btn.base} ${btn.primary}`}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {initial ? 'Save changes' : 'Add expense'}
        </button>
      </div>
    </form>
  );
}

function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-sm text-red-600">
      {children}
    </p>
  );
}
