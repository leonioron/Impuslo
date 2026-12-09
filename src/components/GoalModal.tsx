import { useMemo, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import type { DayPeriod, Goal, GoalCategory, WeekdayIndex } from '../types';
import {
  addDays,
  ALL_WEEKDAYS,
  formatNumberCompact,
  toLocalDateKey,
  WEEKDAY_SHORT,
} from '../utils/dates';
import {
  calculateGoalProjection,
  CATEGORY_LABELS,
  PERIOD_LABELS,
} from '../utils/routineEngine';
import { validateGoalForm } from '../utils/validation';

interface GoalModalProps {
  initialGoal: Goal | null;
  onClose: () => void;
  onSave: (
    payload: {
      title: string;
      category: GoalCategory;
      targetValue: number;
      currentValue: number;
      unit: string;
      deadline: string;
      preferredPeriod: DayPeriod;
      activeDays: WeekdayIndex[];
      notes: string;
      autoGenerateRoutine: boolean;
    },
    editingId: string | null
  ) => void;
}

export function GoalModal({ initialGoal, onClose, onSave }: GoalModalProps) {
  const today = toLocalDateKey();
  const [title, setTitle] = useState(initialGoal?.title ?? '');
  const [category, setCategory] = useState<GoalCategory>(
    initialGoal?.category ?? 'estudo'
  );
  const [targetValue, setTargetValue] = useState(
    String(initialGoal?.targetValue ?? 100)
  );
  const [currentValue, setCurrentValue] = useState(
    String(initialGoal?.currentValue ?? 0)
  );
  const [unit, setUnit] = useState(initialGoal?.unit ?? 'páginas');
  const [deadline, setDeadline] = useState(
    initialGoal?.deadline ?? addDays(today, 30)
  );
  const [preferredPeriod, setPreferredPeriod] = useState<DayPeriod>(
    initialGoal?.preferredPeriod ?? 'morning'
  );
  const [activeDays, setActiveDays] = useState<WeekdayIndex[]>(
    initialGoal?.activeDays ?? [1, 2, 3, 4, 5]
  );
  const [notes, setNotes] = useState(initialGoal?.notes ?? '');
  const [autoGenerateRoutine, setAutoGenerateRoutine] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const previewProjection = useMemo(() => {
    const tVal = Number(targetValue.replace(',', '.'));
    const cVal = Number(currentValue.replace(',', '.'));
    if (!Number.isFinite(tVal) || tVal <= 0 || !deadline) return null;
    return calculateGoalProjection(
      {
        targetValue: tVal,
        currentValue: Number.isFinite(cVal) ? Math.max(0, cVal) : 0,
        startDate: initialGoal?.startDate ?? today,
        deadline,
        activeDays,
        status: 'active',
      },
      today
    );
  }, [targetValue, currentValue, deadline, activeDays, initialGoal?.startDate, today]);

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
    const parsedCurrent = Number(currentValue.replace(',', '.'));

    const check = validateGoalForm({
      title,
      targetValue: parsedTarget,
      currentValue: parsedCurrent,
      unit,
      deadline,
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
        currentValue: parsedCurrent,
        unit: unit.trim(),
        deadline,
        preferredPeriod,
        activeDays,
        notes: notes.trim(),
        autoGenerateRoutine,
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
              placeholder="Ex.: Ler 250 páginas até o fim do mês"
              className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-0">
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

            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Período ideal
              </label>
              <select
                value={preferredPeriod}
                onChange={(e) => setPreferredPeriod(e.target.value as DayPeriod)}
                className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
              >
                {(Object.keys(PERIOD_LABELS) as DayPeriod[]).map((per) => (
                  <option key={per} value={per}>
                    {PERIOD_LABELS[per]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Alvo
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
                Já feito
              </label>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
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
                placeholder="páginas, km..."
                className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-medium text-secondary block">
              Data limite
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-surface-elevated border border-subtle font-mono-num text-sm text-primary focus:outline-none focus:border-accent"
            />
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

          {/* Sugestão Automática de Rotina por Prazo */}
          {previewProjection && previewProjection.remaining > 0 && (
            <div className="p-3.5 rounded-xl bg-accent-soft border border-accent space-y-2 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Sugestão automática de rotina</span>
              </div>
              <p className="text-xs text-primary leading-relaxed tabular-nums">
                Faltam <strong>{formatNumberCompact(previewProjection.remaining)} {unit || 'un'}</strong> em{' '}
                <strong>{previewProjection.activeDaysLeft}</strong> dias ativos. Cota sugerida:{' '}
                <strong>
                  {formatNumberCompact(previewProjection.suggestedDailyQuota)} {unit || 'un'}/dia
                </strong>
                .
              </p>
              <label className="flex items-center gap-2.5 text-xs text-primary pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGenerateRoutine}
                  onChange={(e) => setAutoGenerateRoutine(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-primary)]"
                />
                <span>
                  {initialGoal
                    ? 'Atualizar bloco automático na rotina diária'
                    : 'Criar bloco automático editável na rotina diária'}
                </span>
              </label>
            </div>
          )}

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
