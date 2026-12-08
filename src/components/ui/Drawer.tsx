'use client';

import { useCallback, useId, useRef, type KeyboardEventHandler, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useDialog } from './useDialog';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Extra content beside the title, e.g. a status chip. */
  headerAside?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** When false, Escape, the backdrop and the close button are ignored (e.g. while busy). */
  dismissible?: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  className?: string;
}

/** Full-height side sheet. Children own their scrolling; the header and footer stay fixed. */
export function Drawer({
  open,
  onClose,
  title,
  description,
  headerAside,
  children,
  footer,
  dismissible = true,
  onKeyDown,
  className = 'sm:max-w-5xl',
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const requestClose = useCallback(() => {
    if (dismissible) onClose();
  }, [dismissible, onClose]);

  useDialog(open, requestClose, panelRef);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-[2px]" onClick={requestClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onKeyDown={onKeyDown}
        className={`relative flex h-full w-full animate-slide-in-right flex-col bg-white shadow-2xl ${className}`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="text-lg font-semibold text-slate-900">
                {title}
              </h2>
              {headerAside}
            </div>
            {description && (
              <p id={descriptionId} className="mt-0.5 text-sm text-slate-500">
                {description}
              </p>
            )}
          </div>
          <button
            onClick={requestClose}
            disabled={!dismissible}
            className="-mr-2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
        {footer && <footer className="border-t border-slate-200 bg-white px-5 py-4 sm:px-6">{footer}</footer>}
      </div>
    </div>
  );
}
