import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Goal, GoalCategory, WeekdayIndex } from '../types';
import { ALL_WEEKDAYS, WEEKDAY_SHORT } from '../utils/dates';
import { CATEGORY_LABELS } from '../utils/routineEngine';
import { validateGoalForm } from '../utils/validation';

interface GoalModalProps {
  initialGoal: Goal | null;
  onClose: () => void;
  onSave: (
    payload: {
      title: string;
      category: GoalCategory;
      targetValue: number;
      unit: string;
      activeDays: WeekdayIndex[];
      notes: string;
    },
    editingId: string | null
  ) => void;
}

export function GoalModal({ initialGoal, onClose, onSave }: GoalModalProps) {
  const [title, setTitle] = useState(initialGoal?.title ?? '');
  const [category, setCategory] = useState<GoalCategory>(
    initialGoal?.category ?? 'estudo'
  );
  const [targetValue, setTargetValue] = useState(
    String(initialGoal?.targetValue ?? 1)
  );
  const [unit, setUnit] = useState(initialGoal?.unit ?? 'vez');
  const [activeDays, setActiveDays] = useState<WeekdayIndex[]>(
    initialGoal?.activeDays ?? [...ALL_WEEKDAYS]
  );
  const [notes, setNotes] = useState(initialGoal?.notes ?? '');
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
    const parsedTarget = Number(targetValue.replace(',', '.'));

    const check = validateGoalForm({
      title,
      targetValue: parsedTarget,
      unit,
      activeDays,
    });

    if (!check.valid) {
      setError(check.error ?? 'Verifique os campos preenchidos.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        category,
        targetValue: parsedTarget,
        unit: unit.trim(),
        activeDays,
        notes: notes.trim(),
      },
      initialGoal?.id ?? null
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe-top"
    >
      <div className="w-full max-w-full sm:max-w-lg min-w-0 max-h-[calc(100dvh-var(--app-safe-top)-12px)] bg-surface border border-subtle rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-subtle min-w-0">
          <h2
            id="goal-modal-title"
            className="text-base font-bold text-primary truncate min-w-0"
          >
            {initialGoal ? 'Editar meta' : 'Nova meta'}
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
              Qual é a sua meta?
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Ler 15 páginas de livro"
              className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
              className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
            >
              {(Object.keys(CATEGORY_LABELS) as GoalCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Meta diária
              </label>
              <input
                type="number"
                inputMode="decimal"
                min={0.1}
                step="any"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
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
                placeholder="páginas, km, min..."
                className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="space-y-2 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Dias ativos na semana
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

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Observação motivacional (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Por que essa meta é importante para você?"
              className="w-full min-w-0 p-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
            />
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
