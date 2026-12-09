import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const iconMap = {
    success: <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />,
    info: <Info className="w-4 h-4 text-accent-secondary shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-warning shrink-0" />,
    error: <XCircle className="w-4 h-4 text-danger shrink-0" />,
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 right-4 bottom-24 md:bottom-6 md:left-auto md:right-6 md:max-w-sm z-50 pointer-events-none flex justify-center md:justify-end"
    >
      <div className="pointer-events-auto w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-elevated border border-strong shadow-xl min-w-0">
        {iconMap[toast.kind]}
        <p className="text-sm text-primary flex-1 min-w-0 leading-snug">
          {toast.text}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-secondary hover:text-primary shrink-0 rounded-xl"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
