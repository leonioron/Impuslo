import { useMemo, useRef, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CheckInLog, Goal } from '../types';
import {
  formatFullDateBR,
  formatNumberCompact,
  toLocalDateKey,
  WEEKDAY_LABELS,
} from '../utils/dates';
import {
  calculateTodaySummary,
  CATEGORY_LABELS,
  getCompletedAmountForGoalOnDate,
  getLastCompletedDate,
  isGoalCompletedOnDate,
} from '../utils/routineEngine';
import { Pagination } from './Pagination';

interface GoalsTabProps {
  goals: Goal[];
  checkIns: CheckInLog[];
  onOpenNewGoal: () => void;
  onOpenEditGoal: (goal: Goal) => void;
  onRequestDeleteGoal: (goal: Goal) => void;
}

const PAGE_SIZE = 5;

export function GoalsTab({
  goals,
  checkIns,
  onOpenNewGoal,
  onOpenEditGoal,
  onRequestDeleteGoal,
}: GoalsTabProps) {
  const todayKey = toLocalDateKey();
  const [page, setPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  const summary = useMemo(
    () => calculateTodaySummary(goals, checkIns, todayKey),
    [goals, checkIns, todayKey]
  );

  const totalPages = Math.max(1, Math.ceil(goals.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGoals = goals.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* Resumo das Metas */}
      <div className="bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-primary">Suas metas</h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-secondary mt-1.5 tabular-nums">
            <span>
              {goals.length} {goals.length === 1 ? 'meta ativa' : 'metas ativas'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-accent font-medium">
              {summary.completedForDay}/{summary.totalForDay} concluídas hoje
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

      {/* Lista Paginada de Metas (cada meta em seu próprio card) */}
      <div
        ref={listTopRef}
        className="scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
      >
        <div className="mb-5 min-w-0">
          <h2 className="text-base font-semibold text-primary">
            Metas diárias
          </h2>
        </div>

        {paginatedGoals.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-secondary">
              Nenhuma meta cadastrada ainda.
            </p>
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="min-h-[44px] px-4 rounded-xl bg-accent font-medium text-sm inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Criar meta</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3 min-w-0">
            {paginatedGoals.map((goal) => {
              const doneToday = getCompletedAmountForGoalOnDate(
                checkIns,
                goal.id,
                todayKey
              );
              const completedToday = isGoalCompletedOnDate(
                goal,
                checkIns,
                todayKey
              );
              const displayedToday =
                completedToday && doneToday < goal.targetValue
                  ? goal.targetValue
                  : doneToday;
              const pct = Math.min(
                100,
                Math.round(
                  (displayedToday / Math.max(0.1, goal.targetValue)) * 100
                )
              );
              const lastDate = getLastCompletedDate(goal);

              return (
                <article
                  key={goal.id}
                  className="rounded-xl bg-surface-elevated border border-subtle p-4 space-y-3 min-w-0"
                >
                  {/* Linha superior: categoria e ações de editar/excluir */}
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-secondary min-w-0">
                      <span>{CATEGORY_LABELS[goal.category]}</span>
                      {goal.activeDays.length < 7 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {goal.activeDays
                              .map((d) => WEEKDAY_LABELS[d])
                              .join(', ')}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 -mr-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenEditGoal(goal)}
                        aria-label={`Editar meta ${goal.title}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-secondary hover:text-primary hover:bg-surface shrink-0"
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

                  {/* Título e descrição em largura total do card */}
                  <div className="w-full min-w-0 space-y-1">
                    <h3 className="w-full text-base font-semibold text-primary leading-snug [text-wrap:wrap] break-words">
                      {goal.title}
                    </h3>

                    {goal.notes && (
                      <p className="w-full text-xs text-secondary leading-relaxed break-words">
                        {goal.notes}
                      </p>
                    )}
                  </div>

                  {/* Barra de progresso do dia */}
                  <div className="space-y-2 min-w-0 pt-0.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs min-w-0">
                      <span className="font-mono-num text-primary font-semibold">
                        Hoje: {formatNumberCompact(displayedToday)} /{' '}
                        {formatNumberCompact(goal.targetValue)} {goal.unit}
                      </span>
                      <span className="font-mono-num text-accent font-bold shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Histórico de conclusões */}
                  <div className="text-xs text-secondary space-y-0.5 pt-0.5 min-w-0">
                    {completedToday ? (
                      <p className="inline-flex items-center gap-1.5 text-accent font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Concluída hoje ({formatFullDateBR(todayKey)})</span>
                      </p>
                    ) : lastDate ? (
                      <p className="inline-flex items-center gap-1.5 text-primary tabular-nums">
                        <CalendarCheck2 className="w-3.5 h-3.5 text-accent-secondary shrink-0" />
                        <span>Última conclusão: {formatFullDateBR(lastDate)}</span>
                      </p>
                    ) : (
                      <p className="text-secondary">
                        Pronta para ser concluída hoje
                      </p>
                    )}
                    <p className="tabular-nums text-muted">
                      Total de dias concluídos: {goal.completedDates.length}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Pagination
          currentPage={safePage}
          totalItems={goals.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          scrollTargetRef={listTopRef}
        />
      </div>
    </section>
  );
}
