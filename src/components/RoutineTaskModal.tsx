import { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import type { DayPeriod, Goal, RoutineTask, WeekdayIndex } from '../types';
import { ALL_WEEKDAYS, WEEKDAY_SHORT } from '../utils/dates';
import { PERIOD_LABELS } from '../utils/routineEngine';
import { validateRoutineTaskForm } from '../utils/validation';

interface RoutineTaskModalProps {
  initialTask: RoutineTask | null;
  goals: Goal[];
  onClose: () => void;
  onSave: (
    payload: {
      title: string;
      goalId: string | null;
      period: DayPeriod;
      dailyAmount: number;
      unit: string;
      activeDays: WeekdayIndex[];
    },
    editingId: string | null
  ) => void;
  onDelete?: (task: RoutineTask) => void;
}

export function RoutineTaskModal({
  initialTask,
  goals,
  onClose,
  onSave,
  onDelete,
}: RoutineTaskModalProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [goalId, setGoalId] = useState<string>(initialTask?.goalId ?? '');
  const [period, setPeriod] = useState<DayPeriod>(
    initialTask?.period ?? 'morning'
  );
  const [dailyAmount, setDailyAmount] = useState(
    String(initialTask?.dailyAmount ?? 1)
  );
  const [unit, setUnit] = useState(initialTask?.unit ?? 'sessão');
  const [activeDays, setActiveDays] = useState<WeekdayIndex[]>(
    initialTask?.activeDays ?? [1, 2, 3, 4, 5]
  );
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (day: WeekdayIndex) => {
    setActiveDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleGoalChange = (nextGoalId: string) => {
    setGoalId(nextGoalId);
    const matched = goals.find((g) => g.id === nextGoalId);
    if (matched && !initialTask) {
      setUnit(matched.unit);
      if (!title.trim()) {
        setTitle(matched.title);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(dailyAmount.replace(',', '.'));
    const check = validateRoutineTaskForm({
      title,
      dailyAmount: parsedAmount,
      unit,
      activeDays,
    });
    if (!check.valid) {
      setError(check.error ?? 'Verifique os dados da tarefa.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        goalId: goalId || null,
        period,
        dailyAmount: parsedAmount,
        unit: unit.trim(),
        activeDays,
      },
      initialTask?.id ?? null
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe-top"
    >
      <div className="w-full max-w-full sm:max-w-lg min-w-0 max-h-[calc(100dvh-var(--app-safe-top)-12px)] bg-surface border border-subtle rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-subtle min-w-0">
          <h2
            id="task-modal-title"
            className="text-base font-bold text-primary truncate min-w-0"
          >
            {initialTask ? 'Editar bloco da rotina' : 'Novo bloco da rotina'}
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

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Título do hábito / bloco
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Ler 15 páginas após o café"
              className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Vincular a uma meta (opcional)
            </label>
            <select
              value={goalId}
              onChange={(e) => handleGoalChange(e.target.value)}
              className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
            >
              <option value="">Hábito independente</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2.5 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Período
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as DayPeriod)}
                className="w-full min-w-0 min-h-[44px] px-2.5 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
              >
                {(Object.keys(PERIOD_LABELS) as DayPeriod[]).map((p) => (
                  <option key={p} value={p}>
                    {PERIOD_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Cota/dia
              </label>
              <input
                type="number"
                inputMode="decimal"
                min={0.1}
                step="any"
                value={dailyAmount}
                onChange={(e) => setDailyAmount(e.target.value)}
                className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle font-mono-num text-sm text-primary focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Unidade
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="space-y-2 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Dias ativos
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

          <div className="flex items-center justify-between gap-2 pt-2 pb-safe-bottom">
            {initialTask && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(initialTask)}
                aria-label="Excluir tarefa da rotina"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-danger-soft text-danger flex items-center justify-center shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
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
          </div>
        </form>
      </div>
    </div>
  );
}
