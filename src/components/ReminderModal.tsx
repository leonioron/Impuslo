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
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe-top"
    >
      <div className="w-full max-w-full sm:max-w-md min-w-0 max-h-[calc(100dvh-var(--app-safe-top)-12px)] bg-surface border border-subtle rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-subtle min-w-0">
          <h2
            id="reminder-modal-title"
            className="text-base font-bold text-primary truncate min-w-0"
          >
            {initialReminder ? 'Editar lembrete' : 'Novo lembrete'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-secondary hover:text-primary shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4 min-w-0"
        >
          {error && (
            <div className="p-3 rounded-xl bg-danger-soft text-danger text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-12 gap-3 min-w-0">
            <div className="col-span-5 space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Horário
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle font-mono-num text-sm text-primary focus:outline-none focus:border-accent"
              />
            </div>

            <div className="col-span-7 space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Rótulo
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ex.: Foco da tarde"
                className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Meta em destaque (opcional)
            </label>
            <select
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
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
            <label className="text-xs font-medium text-secondary block">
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
                    className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-accent'
                        : 'bg-surface-elevated border border-subtle text-secondary'
                    }`}
                  >
                    {WEEKDAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 pb-safe-bottom">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl bg-surface-elevated border border-subtle text-sm text-secondary hover:text-primary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-accent font-semibold text-sm inline-flex items-center gap-2"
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
