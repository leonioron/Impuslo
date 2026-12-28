import {
  CalendarCheck2,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CheckInLog, Goal } from '../types';
import {
  addDays,
  formatFullDateBR,
  toLocalDateKey,
  WEEKDAY_LABELS,
} from '../utils/dates';
import {
  getLastCompletedDate,
  isGoalCompletedOnDate,
} from '../utils/routineEngine';
import { CategoryBadge } from './CategoryBadge';
import {
  InfiniteScrollSentinel,
  useInfiniteScroll,
} from './InfiniteScrollLoader';

interface GoalsTabProps {
  goals: Goal[];
  checkIns: CheckInLog[];
  onOpenNewGoal: () => void;
  onOpenEditGoal: (goal: Goal) => void;
  onRequestDeleteGoal: (goal: Goal) => void;
}

export function GoalsTab({
  goals,
  checkIns,
  onOpenNewGoal,
  onOpenEditGoal,
  onRequestDeleteGoal,
}: GoalsTabProps) {
  const todayKey = toLocalDateKey();
  const yesterdayKey = addDays(todayKey, -1);

  const { visibleCount, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll(
    goals.length,
    'goals_list'
  );

  const visibleGoals = goals.slice(0, visibleCount);

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* Lista com Scroll Infinito (10 itens por lote, cada meta em seu card) */}
      <div className="surface-card p-5 sm:p-6 min-w-0">
        <div className="flex items-center justify-between gap-3 pb-4 mb-4 divider-dotted-b min-w-0">
          <h1 className="text-lg font-extrabold text-primary min-w-0">
            Metas diárias
          </h1>

          <button
            type="button"
            onClick={onOpenNewGoal}
            aria-label="Criar nova meta"
            title="Nova meta"
            className="btn-primary-glossy min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {visibleGoals.length === 0 ? (
          <div className="surface-inset py-10 px-4 text-center space-y-3">
            <p className="text-sm font-medium text-primary">
              Nenhuma meta cadastrada ainda.
            </p>
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="btn-primary-glossy min-h-[44px] px-5 font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Criar meta</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3.5 min-w-0">
            {visibleGoals.map((goal) => {
              const completedToday = isGoalCompletedOnDate(
                goal,
                checkIns,
                todayKey
              );
              const lastDate = getLastCompletedDate(goal);
              const isLastDateYesterday = lastDate === yesterdayKey;

              return (
                <article
                  key={goal.id}
                  className="surface-subcard p-4 space-y-3 min-w-0"
                >
                  {/* Linha superior: categoria e ações de editar/excluir */}
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-secondary min-w-0">
                      <CategoryBadge category={goal.category} />
                      {goal.activeDays.length < 7 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium">
                            {goal.activeDays
                              .map((d) => WEEKDAY_LABELS[d])
                              .join(', ')}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenEditGoal(goal)}
                        aria-label={`Editar meta ${goal.title}`}
                        className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                      >
                        <Pencil
                          className="w-4 h-4"
                          style={{ color: 'var(--cat-blue)' }}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteGoal(goal)}
                        aria-label={`Excluir meta ${goal.title}`}
                        className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                      >
                        <Trash2
                          className="w-4 h-4"
                          style={{ color: 'var(--cat-coral)' }}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Título e descrição em largura total do card */}
                  <div className="w-full min-w-0 space-y-1">
                    <h3 className="w-full text-base font-extrabold text-primary leading-snug break-words">
                      {goal.title}
                    </h3>

                    {goal.notes && (
                      <p className="w-full text-xs text-secondary leading-relaxed break-words">
                        {goal.notes}
                      </p>
                    )}
                  </div>

                  {/* Rodapé: histórico de conclusões em DD/MM/YYYY */}
                  <div className="text-xs text-secondary space-y-0.5 pt-2 divider-dotted min-w-0">
                    {completedToday ? (
                      <p
                        className="inline-flex items-center gap-1.5 font-bold tabular-nums"
                        style={{ color: 'var(--cat-mint)' }}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Concluída hoje ({formatFullDateBR(todayKey)})</span>
                      </p>
                    ) : lastDate ? (
                      <p className="inline-flex items-center gap-1.5 text-primary font-medium tabular-nums">
                        <CalendarCheck2
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: 'var(--cat-blue)' }}
                        />
                        <span>
                          Última conclusão:{' '}
                          {isLastDateYesterday
                            ? `Ontem (${formatFullDateBR(lastDate)})`
                            : formatFullDateBR(lastDate)}
                        </span>
                      </p>
                    ) : (
                      <p className="text-secondary">
                        Pronta para ser concluída hoje
                      </p>
                    )}
                    <p className="tabular-nums text-muted font-medium">
                      Total de dias concluídos: {goal.completedDates.length}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <InfiniteScrollSentinel
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          visibleCount={visibleCount}
          totalItems={goals.length}
          sentinelRef={sentinelRef}
        />
      </div>
    </section>
  );
}
