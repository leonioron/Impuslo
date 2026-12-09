import { useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Goal } from '../types';
import {
  formatFullDateBR,
  formatNumberCompact,
  toLocalDateKey,
} from '../utils/dates';
import {
  calculateGoalProjection,
  calculateOverallGoalProgress,
  CATEGORY_LABELS,
  PERIOD_LABELS,
} from '../utils/routineEngine';
import { Pagination } from './Pagination';

interface GoalsTabProps {
  goals: Goal[];
  onOpenNewGoal: () => void;
  onOpenEditGoal: (goal: Goal) => void;
  onRequestDeleteGoal: (goal: Goal) => void;
  onAdjustGoalProgress: (goal: Goal, delta: number) => void;
}

const PAGE_SIZE = 5;

export function GoalsTab({
  goals,
  onOpenNewGoal,
  onOpenEditGoal,
  onRequestDeleteGoal,
  onAdjustGoalProgress,
}: GoalsTabProps) {
  const todayKey = toLocalDateKey();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [page, setPage] = useState(1);
  const [inputDrafts, setInputDrafts] = useState<Record<string, string>>({});
  const listTopRef = useRef<HTMLDivElement>(null);

  const summary = useMemo(() => calculateOverallGoalProgress(goals), [goals]);

  const filteredGoals = useMemo(() => {
    if (filter === 'all') return goals;
    if (filter === 'completed') {
      return goals.filter(
        (g) => g.status === 'completed' || g.currentValue >= g.targetValue
      );
    }
    return goals.filter(
      (g) => g.status === 'active' && g.currentValue < g.targetValue
    );
  }, [goals, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredGoals.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGoals = filteredGoals.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleFilterChange = (next: 'all' | 'active' | 'completed') => {
    setFilter(next);
    setPage(1);
  };

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* Resumo das Metas */}
      <div className="bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-primary">Suas metas</h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-secondary mt-1.5 tabular-nums">
            <span>{summary.activeCount} ativas</span>
            <span aria-hidden="true">·</span>
            <span>{summary.completedCount} concluídas</span>
            <span aria-hidden="true">·</span>
            <span className="text-accent font-medium">
              Média geral {summary.averagePercent}%
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNewGoal}
          aria-label="Criar nova meta"
          className="min-h-[44px] px-4 rounded-xl bg-accent font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>Meta</span>
        </button>
      </div>

      {/* Lista Paginada de Metas */}
      <div
        ref={listTopRef}
        className="scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 min-w-0">
          <h2 className="text-base font-semibold text-primary">
            Progresso e quanto falta
          </h2>

          <div
            role="tablist"
            aria-label="Filtrar metas"
            className="flex items-center gap-1 p-1 rounded-xl bg-muted min-w-0"
          >
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'active', label: 'Ativas' },
                { id: 'completed', label: 'Concluídas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={filter === opt.id}
                onClick={() => handleFilterChange(opt.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  filter === opt.id
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {paginatedGoals.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-secondary">
              Nenhuma meta encontrada nesta seleção.
            </p>
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="min-h-[44px] px-4 rounded-xl bg-accent font-medium text-sm inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Nova meta</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] min-w-0">
            {paginatedGoals.map((goal) => {
              const proj = calculateGoalProjection(goal, todayKey);
              const step = Math.max(1, proj.suggestedDailyQuota || 1);
              const draft = inputDrafts[goal.id] ?? String(goal.currentValue);

              return (
                <article
                  key={goal.id}
                  className="py-5 first:pt-1 last:pb-1 space-y-3.5 min-w-0"
                >
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-secondary">
                        <span>{CATEGORY_LABELS[goal.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{PERIOD_LABELS[goal.preferredPeriod]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                          {formatFullDateBR(goal.deadline)}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-primary mt-1 leading-snug">
                        {goal.title}
                      </h3>

                      {goal.notes && (
                        <p className="text-xs text-secondary mt-1 leading-relaxed">
                          {goal.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenEditGoal(goal)}
                        aria-label={`Editar meta ${goal.title}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-elevated shrink-0"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteGoal(goal)}
                        aria-label={`Excluir meta ${goal.title}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-secondary hover:text-danger hover:bg-danger-soft shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Barra de progresso e métricas exatas */}
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 text-xs min-w-0">
                      <span className="font-mono-num text-primary font-semibold">
                        {formatNumberCompact(goal.currentValue)} /{' '}
                        {formatNumberCompact(goal.targetValue)} {goal.unit}
                      </span>
                      <span className="font-mono-num text-accent font-bold shrink-0">
                        {proj.percent}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${proj.percent}%`,
                          backgroundColor:
                            proj.paceStatus === 'overdue'
                              ? 'var(--danger)'
                              : proj.paceStatus === 'needs_focus'
                                ? 'var(--warning)'
                                : 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Quanto falta + Cota diária sugerida + Stepper */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 min-w-0">
                    <div className="text-xs text-secondary space-y-0.5 min-w-0">
                      {proj.remaining > 0 ? (
                        <>
                          <p className="text-primary font-medium tabular-nums">
                            Faltam {formatNumberCompact(proj.remaining)} {goal.unit}
                            {proj.daysLeft >= 0
                              ? ` · ${proj.daysLeft} ${proj.daysLeft === 1 ? 'dia restante' : 'dias restantes'}`
                              : ' · Prazo vencido'}
                          </p>
                          <p className="tabular-nums">
                            Rotina sugerida:{' '}
                            <span className="text-accent-secondary font-medium">
                              {formatNumberCompact(proj.suggestedDailyQuota)} {goal.unit}/dia ativo
                            </span>
                          </p>
                        </>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-accent font-medium">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Meta alcançada com sucesso!</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 w-full sm:w-48 min-w-0 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAdjustGoalProgress(goal, -step)}
                        disabled={goal.currentValue <= 0}
                        aria-label={`Diminuir progresso de ${goal.title}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-elevated border border-subtle flex items-center justify-center text-primary disabled:opacity-35 shrink-0"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        aria-label={`Valor atual de ${goal.title}`}
                        value={draft}
                        onChange={(e) =>
                          setInputDrafts((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        onBlur={() => {
                          const parsed = Number(draft.replace(',', '.'));
                          if (Number.isFinite(parsed) && parsed >= 0) {
                            const delta = Number((parsed - goal.currentValue).toFixed(2));
                            if (delta !== 0) {
                              onAdjustGoalProgress(goal, delta);
                            }
                          }
                          setInputDrafts((prev) => {
                            const copy = { ...prev };
                            delete copy[goal.id];
                            return copy;
                          });
                        }}
                        className="flex-1 min-w-0 w-0 min-h-[44px] px-2 text-center font-mono-num text-sm rounded-xl bg-surface-elevated border border-subtle text-primary focus:outline-none focus:border-accent"
                      />

                      <button
                        type="button"
                        onClick={() => onAdjustGoalProgress(goal, step)}
                        aria-label={`Avançar ${step} ${goal.unit} em ${goal.title}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-accent flex items-center justify-center shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Pagination
          currentPage={safePage}
          totalItems={filteredGoals.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          scrollTargetRef={listTopRef}
        />
      </div>
    </section>
  );
}
