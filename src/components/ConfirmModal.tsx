import { X } from 'lucide-react';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirmar',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe-top"
    >
      <div className="w-full max-w-full sm:max-w-md min-w-0 bg-surface border border-subtle rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-subtle min-w-0">
          <h2
            id="confirm-modal-title"
            className="text-base font-bold text-primary truncate min-w-0"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar confirmação"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-secondary hover:text-primary shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 pb-safe-bottom">
          <p className="text-sm text-secondary leading-relaxed">{message}</p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-4 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold ${
                destructive
                  ? 'bg-[var(--danger)] text-white'
                  : 'bg-accent'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
