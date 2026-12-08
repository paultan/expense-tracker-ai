'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Expense, ExpenseInput } from '@/types/expense';
import { formatCurrency } from '@/lib/format';
import { ExpenseForm } from '@/components/ExpenseForm';
import { Modal } from '@/components/ui/Modal';
import { btn } from '@/components/ui/styles';
import { useExpenses } from './ExpensesContext';
import { useToast } from './ToastContext';

interface ExpenseActionsValue {
  openAdd: () => void;
  openEdit: (expense: Expense) => void;
  requestDelete: (expense: Expense) => void;
}

const ExpenseActionsContext = createContext<ExpenseActionsValue | null>(null);

type FormState = { mode: 'add' } | { mode: 'edit'; expense: Expense } | null;

/** Owns the add/edit modal and delete confirmation so any page or the navbar can trigger them. */
export function ExpenseActionsProvider({ children }: { children: ReactNode }) {
  const { addExpense, updateExpense, deleteExpense, restoreExpense } = useExpenses();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(null);
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);

  const closeForm = useCallback(() => setForm(null), []);
  const closeDelete = useCallback(() => setPendingDelete(null), []);

  const handleSubmit = (input: ExpenseInput) => {
    if (form?.mode === 'edit') {
      updateExpense(form.expense.id, input);
      toast('Expense updated');
    } else {
      addExpense(input);
      toast(`Added ${formatCurrency(input.amount)} for ${input.description}`);
    }
    setForm(null);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    try {
      const removed = deleteExpense(pendingDelete.id);
      toast('Expense deleted', {
        action: removed
          ? {
              label: 'Undo',
              onClick: () => {
                try {
                  restoreExpense(removed);
                } catch (e) {
                  toast((e as Error).message, { kind: 'error' });
                }
              },
            }
          : undefined,
      });
    } catch (e) {
      toast((e as Error).message, { kind: 'error' });
    }
    setPendingDelete(null);
  };

  const value: ExpenseActionsValue = {
    openAdd: useCallback(() => setForm({ mode: 'add' }), []),
    openEdit: useCallback((expense: Expense) => setForm({ mode: 'edit', expense }), []),
    requestDelete: useCallback((expense: Expense) => setPendingDelete(expense), []),
  };

  return (
    <ExpenseActionsContext.Provider value={value}>
      {children}

      <Modal
        open={form !== null}
        onClose={closeForm}
        title={form?.mode === 'edit' ? 'Edit expense' : 'Add expense'}
        description={form?.mode === 'edit' ? 'Update the details of this expense.' : 'Record a new purchase or bill.'}
      >
        {form && (
          <ExpenseForm
            key={form.mode === 'edit' ? form.expense.id : 'new'}
            initial={form.mode === 'edit' ? form.expense : undefined}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        )}
      </Modal>

      <Modal open={pendingDelete !== null} onClose={closeDelete} title="Delete expense?" size="sm">
        {pendingDelete && (
          <>
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-900">{pendingDelete.description}</span> ({formatCurrency(pendingDelete.amount)}) will be
              removed. You can undo this right after.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button onClick={closeDelete} className={`${btn.base} ${btn.secondary}`}>
                Cancel
              </button>
              <button onClick={confirmDelete} data-autofocus className={`${btn.base} ${btn.danger}`}>
                Delete
              </button>
            </div>
          </>
        )}
      </Modal>
    </ExpenseActionsContext.Provider>
  );
}

export function useExpenseActions(): ExpenseActionsValue {
  const ctx = useContext(ExpenseActionsContext);
  if (!ctx) throw new Error('useExpenseActions must be used inside <ExpenseActionsProvider>');
  return ctx;
}
