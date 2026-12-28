import { useMemo, useRef, useState } from 'react';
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
  CATEGORY_LABELS,
  getCompletedAmountForGoalOnDate,
  getGoalsForDate,
  isGoalCompletedOnDate,
} from '../utils/routineEngine';
import { ProgressRing } from './Charts';
import { Pagination } from './Pagination';

interface TodayTabProps {
  goals: Goal[];
  checkIns: CheckInLog[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onLogGoalAmount: (goal: Goal, delta: number, dateKey: string) => void;
  onOpenNewGoal: () => void;
}

const PAGE_SIZE = 5;

export function TodayTab({
  goals,
  checkIns,
  selectedDate,
  onSelectDate,
  onLogGoalAmount,
  onOpenNewGoal,
}: TodayTabProps) {
  const todayKey = toLocalDateKey();
  const [page, setPage] = useState(1);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const listTopRef = useRef<HTMLDivElement>(null);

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

  const totalPages = Math.max(1, Math.ceil(scheduledForDay.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGoals = scheduledForDay.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleDateClick = (dateKey: string) => {
    onSelectDate(dateKey);
    setPage(1);
  };

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* 1º Card: Calendário rápido */}
      <div className="bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex flex-col gap-4 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h1 className="text-sm font-semibold text-primary">
            Calendário rápido
          </h1>
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => handleDateClick(todayKey)}
              aria-label="Voltar para hoje"
              className="min-h-[44px] min-w-[44px] -my-2 flex items-center justify-center text-accent rounded-xl shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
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
                onClick={() => handleDateClick(dayKey)}
                aria-label={`Dia ${formatShortDateBR(dayKey)}`}
                className={`min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors min-w-0 ${
                  isSelected
                    ? 'bg-accent font-semibold'
                    : 'bg-surface-elevated text-primary border border-subtle hover:border-strong'
                }`}
              >
                <span
                  className={`text-[10px] ${
                    isSelected ? 'opacity-85' : 'text-secondary'
                  }`}
                >
                  {WEEKDAY_LABELS[getWeekdayIndex(dayKey)].slice(0, 3)}
                </span>
                <span className="font-mono-num text-sm leading-none">
                  {dayKey.slice(8, 10)}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    allDone
                      ? isSelected
                        ? 'bg-current'
                        : 'bg-[var(--accent-primary)]'
                      : isToday
                        ? 'bg-[var(--warning)]'
                        : 'bg-transparent'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 2º Card: Rotina do dia com barra de progresso circular no canto superior direito */}
      <div
        ref={listTopRef}
        className="scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
      >
        <div className="flex items-center justify-between gap-4 mb-5 min-w-0">
          <h2 className="text-base font-semibold text-primary min-w-0">
            Rotina do dia
          </h2>

          <ProgressRing
            percent={dayCompletionRate}
            size={84}
            strokeWidth={7}
            sublabel={`${completedGoalsCount}/${scheduledForDay.length}`}
          />
        </div>

        {paginatedGoals.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-secondary">
              Nenhuma meta programada para este dia.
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
                  className="rounded-xl bg-surface-elevated border border-subtle p-4 space-y-3 min-w-0"
                >
                  <div className="flex items-start justify-between gap-3 min-w-0">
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
                      className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                        isComplete
                          ? 'bg-accent border-accent'
                          : 'bg-surface border-strong text-secondary hover:border-accent'
                      }`}
                    >
                      <Check
                        className={`w-5 h-5 ${
                          isComplete ? 'opacity-100' : 'opacity-35'
                        }`}
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          isComplete
                            ? 'text-secondary line-through'
                            : 'text-primary'
                        }`}
                      >
                        {goal.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-secondary mt-1">
                        <span>{CATEGORY_LABELS[goal.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {formatNumberCompact(displayedDone)}/
                          {formatNumberCompact(goal.targetValue)} {goal.unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Barra de progresso + Stepper responsivo */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pl-0 sm:pl-14 min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: 'var(--accent-primary)',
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
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-surface border border-subtle flex items-center justify-center text-primary disabled:opacity-35 shrink-0"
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
                        className="flex-1 min-w-0 w-0 min-h-[44px] px-2 text-center font-mono-num text-sm rounded-xl bg-surface border border-subtle text-primary focus:outline-none focus:border-accent"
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
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-accent flex items-center justify-center shrink-0"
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

        <Pagination
          currentPage={safePage}
          totalItems={scheduledForDay.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          scrollTargetRef={listTopRef}
        />
      </div>
    </section>
  );
}
