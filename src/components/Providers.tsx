'use client';

import type { ReactNode } from 'react';
import { ExpensesProvider } from '@/context/ExpensesContext';
import { ToastProvider } from '@/context/ToastContext';
import { ExpenseActionsProvider } from '@/context/ExpenseActionsContext';
import { CloudProvider } from '@/context/CloudContext';
import { CloudDialogsProvider } from '@/components/cloud/CloudDialogs';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ExpensesProvider>
        <ExpenseActionsProvider>
          <CloudProvider>
            <CloudDialogsProvider>{children}</CloudDialogsProvider>
          </CloudProvider>
        </ExpenseActionsProvider>
      </ExpensesProvider>
    </ToastProvider>
  );
}
