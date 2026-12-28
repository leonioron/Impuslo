import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const iconMap = {
    success: (
      <CheckCircle2
        className="w-5 h-5 shrink-0"
        style={{ color: 'var(--cat-mint)' }}
      />
    ),
    info: (
      <Info className="w-5 h-5 shrink-0" style={{ color: 'var(--cat-blue)' }} />
    ),
    warning: (
      <AlertTriangle
        className="w-5 h-5 shrink-0"
        style={{ color: 'var(--cat-orange)' }}
      />
    ),
    error: (
      <XCircle
        className="w-5 h-5 shrink-0"
        style={{ color: 'var(--cat-coral)' }}
      />
    ),
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 right-4 bottom-24 md:bottom-6 md:left-auto md:right-6 md:max-w-sm z-50 pointer-events-none flex justify-center md:justify-end"
    >
      <div className="pointer-events-auto w-full flex items-center gap-3 px-4 py-3 surface-card min-w-0">
        {iconMap[toast.kind]}
        <p className="text-sm font-medium text-primary flex-1 min-w-0 leading-snug">
          {toast.text}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-secondary hover:text-primary shrink-0 rounded-[12px]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
