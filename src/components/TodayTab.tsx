import { useMemo, useState } from 'react';
import { Check, Minus, Plus, RotateCcw } from 'lucide-react';
import type { CheckInLog, Goal } from '../types';
import {
  formatNumberCompact,
  formatShortDateBR,
  getLastNDays,
  getWeekdayIndex,
  toLocalDateKey,
  WEEKDAY_LABELS,
} from '../utils/dates';
import {
  getCompletedAmountForGoalOnDate,
  getGoalsForDate,
  isGoalCompletedOnDate,
} from '../utils/routineEngine';
import { CategoryBadge } from './CategoryBadge';
import {
  InfiniteScrollSentinel,
  useInfiniteScroll,
} from './InfiniteScrollLoader';

interface TodayTabProps {
  goals: Goal[];
  checkIns: CheckInLog[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onLogGoalAmount: (goal: Goal, delta: number, dateKey: string) => void;
  onOpenNewGoal: () => void;
}

export function TodayTab({
  goals,
  checkIns,
  selectedDate,
  onSelectDate,
  onLogGoalAmount,
  onOpenNewGoal,
}: TodayTabProps) {
  const todayKey = toLocalDateKey();
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});

  const last7Days = useMemo(() => getLastNDays(7, todayKey), [todayKey]);

  const scheduledForDay = useMemo(
    () => getGoalsForDate(goals, selectedDate),
    [goals, selectedDate]
  );

  const completedGoalsCount = useMemo(() => {
    return scheduledForDay.filter((goal) =>
      isGoalCompletedOnDate(goal, checkIns, selectedDate)
    ).length;
  }, [scheduledForDay, checkIns, selectedDate]);

  const dayCompletionRate =
    scheduledForDay.length > 0
      ? Math.round((completedGoalsCount / scheduledForDay.length) * 100)
      : 0;

  const { visibleCount, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll(
    scheduledForDay.length,
    selectedDate
  );

  const visibleGoals = scheduledForDay.slice(0, visibleCount);

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* 1º Card: Calendário rápido */}
      <div className="surface-card p-5 sm:p-6 flex flex-col gap-4 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h1 className="text-base font-extrabold text-primary">
            Calendário rápido
          </h1>
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => onSelectDate(todayKey)}
              aria-label="Voltar para hoje"
              className="btn-secondary-pillow min-h-[44px] min-w-[44px] -my-1 flex items-center justify-center shrink-0"
            >
              <RotateCcw
                className="w-4 h-4"
                style={{ color: 'var(--accent-secondary)' }}
              />
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1.5 min-w-0">
          {last7Days.map((dayKey) => {
            const isSelected = dayKey === selectedDate;
            const isToday = dayKey === todayKey;
            const dayGoals = getGoalsForDate(goals, dayKey);
            const doneCount = dayGoals.filter((g) =>
              isGoalCompletedOnDate(g, checkIns, dayKey)
            ).length;
            const allDone = dayGoals.length > 0 && doneCount === dayGoals.length;

            return (
              <button
                key={dayKey}
                type="button"
                onClick={() => onSelectDate(dayKey)}
                aria-label={`Dia ${formatShortDateBR(dayKey)}`}
                className={`min-h-[58px] flex flex-col items-center justify-center gap-1 transition-all min-w-0 ${
                  isSelected ? 'chip-active' : 'chip-inactive'
                }`}
              >
                <span
                  className={`text-[10px] font-bold ${
                    isSelected ? 'text-accent-strong' : 'text-secondary'
                  }`}
                >
                  {WEEKDAY_LABELS[getWeekdayIndex(dayKey)].slice(0, 3)}
                </span>
                <span className="font-mono-num text-sm font-bold leading-none">
                  {dayKey.slice(8, 10)}
                </span>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: allDone
                      ? 'var(--cat-mint)'
                      : isToday
                        ? 'var(--accent-primary)'
                        : 'transparent',
                  }}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 2º Card: Rotina do dia com barra de progresso horizontal no cabeçalho */}
      <div className="surface-card p-5 sm:p-6 min-w-0">
        <div className="space-y-3 pb-4 mb-4 divider-dotted-b min-w-0">
          <div className="flex items-baseline justify-between gap-3 min-w-0">
            <h2 className="text-lg font-extrabold text-primary min-w-0">
              Rotina do dia
            </h2>
            <span className="font-mono-num text-xs font-bold text-secondary shrink-0">
              {completedGoalsCount}/{scheduledForDay.length}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Progresso da rotina do dia"
            aria-valuenow={dayCompletionRate}
            aria-valuemin={0}
            aria-valuemax={100}
            className="w-full h-3.5 rounded-full surface-inset overflow-hidden p-[2px]"
          >
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${dayCompletionRate}%`,
                background:
                  dayCompletionRate >= 100
                    ? 'var(--progress-done-bg)'
                    : 'var(--progress-active-bg)',
              }}
            />
          </div>
        </div>

        {visibleGoals.length === 0 ? (
          <div className="surface-inset py-10 px-4 text-center space-y-3">
            <p className="text-sm font-medium text-primary">
              Nenhuma meta programada para este dia.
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
              const doneOnDate = getCompletedAmountForGoalOnDate(
                checkIns,
                goal.id,
                selectedDate
              );
              const isComplete = isGoalCompletedOnDate(
                goal,
                checkIns,
                selectedDate
              );
              const displayedDone =
                isComplete && doneOnDate < goal.targetValue
                  ? goal.targetValue
                  : doneOnDate;
              const pct = Math.min(
                100,
                Math.round(
                  (displayedDone / Math.max(0.1, goal.targetValue)) * 100
                )
              );
              const stepSize =
                goal.targetValue >= 20 ? Math.round(goal.targetValue / 4) : 1;
              const draftVal = customDrafts[goal.id] ?? String(displayedDone);

              return (
                <div
                  key={goal.id}
                  className="surface-subcard p-4 space-y-3 min-w-0"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onLogGoalAmount(
                          goal,
                          isComplete
                            ? -displayedDone
                            : goal.targetValue - displayedDone,
                          selectedDate
                        )
                      }
                      aria-label={
                        isComplete
                          ? `Desmarcar ${goal.title}`
                          : `Concluir ${goal.title}`
                      }
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 ${
                        isComplete
                          ? 'btn-primary-glossy'
                          : 'btn-secondary-pillow'
                      }`}
                    >
                      <Check
                        className={`w-5 h-5 ${
                          isComplete ? 'opacity-100' : 'opacity-40'
                        }`}
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-bold leading-snug break-words ${
                          isComplete
                            ? 'text-secondary line-through'
                            : 'text-primary'
                        }`}
                      >
                        {goal.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-secondary mt-1.5">
                        <CategoryBadge category={goal.category} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num font-bold text-primary">
                          {formatNumberCompact(displayedDone)}/
                          {formatNumberCompact(goal.targetValue)} {goal.unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Barra de progresso + Stepper responsivo */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pl-0 sm:pl-14 min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="w-full h-3 rounded-full surface-inset overflow-hidden p-[2px]">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${pct}%`,
                            background: isComplete
                              ? 'var(--progress-done-bg)'
                              : 'var(--progress-active-bg)',
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 w-full sm:w-44 min-w-0 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const dec = Math.min(displayedDone, stepSize);
                          if (dec > 0) {
                            onLogGoalAmount(goal, -dec, selectedDate);
                            setCustomDrafts((prev) => {
                              const copy = { ...prev };
                              delete copy[goal.id];
                              return copy;
                            });
                          }
                        }}
                        disabled={displayedDone <= 0}
                        aria-label={`Diminuir ${goal.title}`}
                        className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        aria-label={`Quantidade feita de ${goal.title}`}
                        value={draftVal}
                        onChange={(e) =>
                          setCustomDrafts((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        onBlur={() => {
                          const parsed = Number(draftVal.replace(',', '.'));
                          if (Number.isFinite(parsed) && parsed >= 0) {
                            const delta = Number(
                              (parsed - displayedDone).toFixed(2)
                            );
                            if (delta !== 0) {
                              onLogGoalAmount(goal, delta, selectedDate);
                            }
                          }
                          setCustomDrafts((prev) => {
                            const copy = { ...prev };
                            delete copy[goal.id];
                            return copy;
                          });
                        }}
                        className="input-field flex-1 min-w-0 w-0 min-h-[44px] px-2 text-center font-mono-num text-sm font-bold"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          onLogGoalAmount(goal, stepSize, selectedDate);
                          setCustomDrafts((prev) => {
                            const copy = { ...prev };
                            delete copy[goal.id];
                            return copy;
                          });
                        }}
                        aria-label={`Aumentar ${goal.title}`}
                        className="btn-primary-glossy min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <InfiniteScrollSentinel
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          visibleCount={visibleCount}
          totalItems={scheduledForDay.length}
          sentinelRef={sentinelRef}
        />
      </div>
    </section>
  );
}
