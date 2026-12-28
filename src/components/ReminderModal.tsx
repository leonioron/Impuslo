import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Goal, ReminderSchedule, WeekdayIndex } from '../types';
import { ALL_WEEKDAYS, WEEKDAY_SHORT } from '../utils/dates';
import { validateReminderForm } from '../utils/validation';

interface ReminderModalProps {
  initialReminder: ReminderSchedule | null;
  goals: Goal[];
  onClose: () => void;
  onSave: (
    payload: {
      time: string;
      label: string;
      activeDays: WeekdayIndex[];
      goalId: string | null;
      enabled: boolean;
    },
    editingId: string | null
  ) => void;
}

export function ReminderModal({
  initialReminder,
  goals,
  onClose,
  onSave,
}: ReminderModalProps) {
  const [time, setTime] = useState(initialReminder?.time ?? '09:00');
  const [label, setLabel] = useState(
    initialReminder?.label ?? 'Check-in de foco'
  );
  const [goalId, setGoalId] = useState(initialReminder?.goalId ?? '');
  const [activeDays, setActiveDays] = useState<WeekdayIndex[]>(
    initialReminder?.activeDays ?? [1, 2, 3, 4, 5]
  );
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (day: WeekdayIndex) => {
    setActiveDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateReminderForm({ time, label, activeDays });
    if (!check.valid) {
      setError(check.error ?? 'Verifique os campos.');
      return;
    }

    onSave(
      {
        time,
        label: label.trim(),
        activeDays,
        goalId: goalId || null,
        enabled: initialReminder?.enabled ?? true,
      },
      initialReminder?.id ?? null
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
      className="fixed inset-0 z-50 modal-backdrop backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe-top pb-safe-bottom"
    >
      <div className="surface-card w-full max-w-full sm:max-w-md min-w-0 max-h-[calc(100dvh-var(--app-safe-top)-var(--app-safe-bottom)-12px)] rounded-b-none sm:rounded-[18px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 divider-dotted-b min-w-0">
          <h2
            id="reminder-modal-title"
            className="text-base font-extrabold text-primary truncate min-w-0"
          >
            {initialReminder ? 'Editar lembrete' : 'Novo lembrete'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4 min-w-0"
        >
          {error && (
            <div
              className="p-3 rounded-[12px] bg-danger-soft border text-danger text-xs font-bold"
              style={{ borderColor: 'var(--danger)' }}
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-12 gap-3 min-w-0">
            <div className="col-span-5 space-y-1.5 min-w-0">
              <label className="text-xs font-bold text-secondary block">
                Horário
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="input-field w-full min-w-0 min-h-[44px] px-3 font-mono-num text-sm font-bold"
              />
            </div>

            <div className="col-span-7 space-y-1.5 min-w-0">
              <label className="text-xs font-bold text-secondary block">
                Rótulo
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ex.: Foco da tarde"
                className="input-field w-full min-w-0 min-h-[44px] px-3.5 text-sm font-medium"
              />
            </div>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-bold text-secondary block">
              Meta em destaque (opcional)
            </label>
            <select
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="input-field w-full min-w-0 min-h-[44px] px-3 text-sm font-medium"
            >
              <option value="">Automático (próxima meta ativa)</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 min-w-0">
            <label className="text-xs font-bold text-secondary block">
              Dias do aviso
            </label>
            <div className="grid grid-cols-7 gap-1.5 min-w-0">
              {ALL_WEEKDAYS.map((day) => {
                const selected = activeDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`min-h-[44px] text-xs font-bold transition-all ${
                      selected ? 'chip-active' : 'chip-inactive'
                    }`}
                  >
                    {WEEKDAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 divider-dotted">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary-pillow min-h-[46px] px-4 text-sm font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary-glossy min-h-[46px] px-5 font-bold text-sm inline-flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Salvar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
