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
      className="fixed inset-0 z-50 modal-backdrop backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe-top pb-safe-bottom"
    >
      <div className="surface-card w-full max-w-full sm:max-w-md min-w-0 rounded-b-none sm:rounded-[18px] overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 divider-dotted-b min-w-0">
          <h2
            id="confirm-modal-title"
            className="text-base font-extrabold text-primary truncate min-w-0"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar confirmação"
            className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <p className="text-sm font-medium text-secondary leading-relaxed">
            {message}
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2 divider-dotted">
            <button
              type="button"
              onClick={onCancel}
              className="btn-secondary-pillow min-h-[46px] px-4 text-sm font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`min-h-[46px] px-5 text-sm font-bold ${
                destructive ? 'btn-danger-glossy' : 'btn-primary-glossy'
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
