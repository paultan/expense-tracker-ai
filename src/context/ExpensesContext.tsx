'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Expense, ExpenseInput } from '@/types/expense';
import { generateId, loadExpenses, saveExpenses } from '@/lib/storage';

interface ExpensesContextValue {
  expenses: Expense[];
  isLoaded: boolean;
  loadError: string | null;
  /** All mutations throw if the data cannot be persisted. */
  addExpense: (input: ExpenseInput) => Expense;
  addMany: (inputs: ExpenseInput[]) => void;
  updateExpense: (id: string, input: ExpenseInput) => void;
  deleteExpense: (id: string) => Expense | undefined;
  restoreExpense: (expense: Expense) => void;
  clearAll: () => void;
}

const ExpensesContext = createContext<ExpensesContextValue | null>(null);

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const ref = useRef<Expense[]>([]);

  const load = useCallback(() => {
    try {
      const data = loadExpenses();
      ref.current = data;
      setExpenses(data);
      setLoadError(null);
    } catch (err) {
      console.error(err);
      setLoadError('Your saved expenses could not be read. They may be corrupted.');
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
    // Keep multiple open tabs in sync.
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith('expense-tracker:')) load();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [load]);

  /** Persist first so a storage failure leaves state untouched. */
  const commit = useCallback((next: Expense[]) => {
    try {
      saveExpenses(next);
    } catch (err) {
      console.error(err);
      throw new Error('Could not save — your browser storage may be full or disabled.');
    }
    ref.current = next;
    setExpenses(next);
  }, []);

  const addExpense = useCallback(
    (input: ExpenseInput) => {
      const now = new Date().toISOString();
      const expense: Expense = { ...input, id: generateId(), createdAt: now, updatedAt: now };
      commit([expense, ...ref.current]);
      return expense;
    },
    [commit],
  );

  const addMany = useCallback(
    (inputs: ExpenseInput[]) => {
      const now = new Date().toISOString();
      commit([...inputs.map((i) => ({ ...i, id: generateId(), createdAt: now, updatedAt: now })), ...ref.current]);
    },
    [commit],
  );

  const updateExpense = useCallback(
    (id: string, input: ExpenseInput) => {
      if (!ref.current.some((e) => e.id === id)) throw new Error('That expense no longer exists.');
      commit(ref.current.map((e) => (e.id === id ? { ...e, ...input, updatedAt: new Date().toISOString() } : e)));
    },
    [commit],
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const target = ref.current.find((e) => e.id === id);
      commit(ref.current.filter((e) => e.id !== id));
      return target;
    },
    [commit],
  );

  const restoreExpense = useCallback(
    (expense: Expense) => {
      if (!ref.current.some((e) => e.id === expense.id)) commit([expense, ...ref.current]);
    },
    [commit],
  );

  const clearAll = useCallback(() => commit([]), [commit]);

  const value = useMemo(
    () => ({ expenses, isLoaded, loadError, addExpense, addMany, updateExpense, deleteExpense, restoreExpense, clearAll }),
    [expenses, isLoaded, loadError, addExpense, addMany, updateExpense, deleteExpense, restoreExpense, clearAll],
  );

  return <ExpensesContext.Provider value={value}>{children}</ExpensesContext.Provider>;
}

export function useExpenses(): ExpensesContextValue {
  const ctx = useContext(ExpensesContext);
  if (!ctx) throw new Error('useExpenses must be used inside <ExpensesProvider>');
  return ctx;
}
