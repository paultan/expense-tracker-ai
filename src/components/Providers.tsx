'use client';

import type { ReactNode } from 'react';
import { ExpensesProvider } from '@/context/ExpensesContext';
import { ToastProvider } from '@/context/ToastContext';
import { ExpenseActionsProvider } from '@/context/ExpenseActionsContext';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ExpensesProvider>
        <ExpenseActionsProvider>{children}</ExpenseActionsProvider>
      </ExpensesProvider>
    </ToastProvider>
  );
}
