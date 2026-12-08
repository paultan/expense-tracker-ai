'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CloudUpload, LayoutDashboard, ListOrdered, Plus, Wallet } from 'lucide-react';
import { useExpenseActions } from '@/context/ExpenseActionsContext';
import { btn } from './ui/styles';
import { SyncStatus } from './cloud/SyncStatus';

const LINKS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/expenses', label: 'Expenses', icon: ListOrdered },
  { href: '/exports', label: 'Export & share', icon: CloudUpload },
];

export function Navbar() {
  const pathname = usePathname();
  const { openAdd } = useExpenseActions();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Wallet className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <span className="hidden sm:inline">Expense Tracker</span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Main">
            {LINKS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  <span className={href === '/' ? '' : 'hidden sm:inline'}>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto">
            <SyncStatus />
          </div>

          <button onClick={openAdd} className={`${btn.base} ${btn.primary} hidden sm:inline-flex`}>
            <Plus className="h-4 w-4" aria-hidden />
            Add expense
          </button>
        </div>
      </header>

      {/* Mobile floating action button */}
      <button
        onClick={openAdd}
        aria-label="Add expense"
        className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 sm:hidden"
      >
        <Plus className="h-6 w-6" aria-hidden />
      </button>
    </>
  );
}
