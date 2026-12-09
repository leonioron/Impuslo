import { useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Check,
  Flame,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type {
  AppSettings,
  CheckInLog,
  Goal,
  RoutineTask,
} from '../types';
import {
  formatNumberCompact,
  formatShortDateBR,
  getLastNDays,
  getWeekdayIndex,
  toLocalDateKey,
  WEEKDAY_LABELS,
} from '../utils/dates';
import {
  calculateCurrentStreak,
  calculateGoalProjection,
  getCompletedAmountForTaskOnDate,
  getTasksForDate,
  PERIOD_LABELS,
} from '../utils/routineEngine';
import { getDailyMotivationalHeadline } from '../data/motivationalMessages';
import { ProgressRing } from './Charts';
import { Pagination } from './Pagination';

interface TodayTabProps {
  goals: Goal[];
  routineTasks: RoutineTask[];
  checkIns: CheckInLog[];
  settings: AppSettings;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onLogTaskAmount: (task: RoutineTask, delta: number, dateKey: string) => void;
  onOpenNewTask: () => void;
  onOpenEditTask: (task: RoutineTask) => void;
  onTriggerQuickBoostNotification: () => void;
}

const PAGE_SIZE = 5;

export function TodayTab({
  goals,
  routineTasks,
  checkIns,
  settings,
  selectedDate,
  onSelectDate,
  onLogTaskAmount,
  onOpenNewTask,
  onOpenEditTask,
  onTriggerQuickBoostNotification,
}: TodayTabProps) {
  const todayKey = toLocalDateKey();
  const [periodFilter, setPeriodFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [page, setPage] = useState(1);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const listTopRef = useRef<HTMLDivElement>(null);

  const last7Days = useMemo(() => getLastNDays(7, todayKey), [todayKey]);

  const scheduledForDay = useMemo(
    () => getTasksForDate(routineTasks, goals, selectedDate),
    [routineTasks, goals, selectedDate]
  );

  const filteredTasks = useMemo(() => {
    if (periodFilter === 'all') return scheduledForDay;
    return scheduledForDay.filter((t) => t.period === periodFilter);
  }, [scheduledForDay, periodFilter]);

  const completedTasksCount = useMemo(() => {
    return scheduledForDay.filter((task) => {
      const done = getCompletedAmountForTaskOnDate(checkIns, task.id, selectedDate);
      return done >= task.dailyAmount;
    }).length;
  }, [scheduledForDay, checkIns, selectedDate]);

  const dayCompletionRate =
    scheduledForDay.length > 0
      ? Math.round((completedTasksCount / scheduledForDay.length) * 100)
      : 0;

  const streak = useMemo(
    () => calculateCurrentStreak(checkIns, todayKey),
    [checkIns, todayKey]
  );

  const motivational = useMemo(
    () =>
      getDailyMotivationalHeadline(
        settings.tone,
        dayCompletionRate,
        streak,
        settings.userName
      ),
    [settings.tone, dayCompletionRate, streak, settings.userName]
  );

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTasks = filteredTasks.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const goalById = useMemo(() => {
    const map = new Map<string, Goal>();
    for (const g of goals) map.set(g.id, g);
    return map;
  }, [goals]);

  const handleFilterChange = (next: 'all' | 'morning' | 'afternoon' | 'evening') => {
    setPeriodFilter(next);
    setPage(1);
  };

  const handleDateClick = (dateKey: string) => {
    onSelectDate(dateKey);
    setPage(1);
  };

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* Hero / Pulso Motivacional do Dia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        <div className="lg:col-span-7 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 min-w-0">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 text-xs text-secondary">
              <span>{selectedDate === todayKey ? 'Hoje' : formatShortDateBR(selectedDate)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-accent-secondary font-medium">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                {streak} {streak === 1 ? 'dia seguido' : 'dias seguidos'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-primary leading-snug">
              {motivational.title}
            </h1>
            <p className="text-sm text-secondary leading-relaxed">
              {motivational.subtitle}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onTriggerQuickBoostNotification}
                aria-label="Receber lembrete motivacional agora"
                title="Enviar incentivo agora"
                className="min-h-[44px] px-3.5 rounded-xl bg-accent-soft text-accent font-medium text-xs inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              >
                <BellRing className="w-4 h-4 shrink-0" />
                <span>Incentivo</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewTask}
                aria-label="Nova tarefa de rotina"
                title="Nova tarefa diária"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-accent flex items-center justify-center shrink-0 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          <ProgressRing
            percent={dayCompletionRate}
            size={116}
            strokeWidth={10}
            sublabel={`${completedTasksCount}/${scheduledForDay.length} hoje`}
          />
        </div>

        {/* Seletor Horizontal dos 7 Dias */}
        <div className="lg:col-span-5 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-primary">Calendário rápido</h2>
            {selectedDate !== todayKey && (
              <button
                type="button"
                onClick={() => handleDateClick(todayKey)}
                aria-label="Voltar para hoje"
                className="min-h-[44px] min-w-[44px] -my-2 flex items-center justify-center text-accent rounded-xl"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5 min-w-0">
            {last7Days.map((dayKey) => {
              const isSelected = dayKey === selectedDate;
              const isToday = dayKey === todayKey;
              const dayTasks = getTasksForDate(routineTasks, goals, dayKey);
              const doneCount = dayTasks.filter(
                (t) => getCompletedAmountForTaskOnDate(checkIns, t.id, dayKey) >= t.dailyAmount
              ).length;
              const allDone = dayTasks.length > 0 && doneCount === dayTasks.length;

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
      </div>

      {/* Lista de Rotina Diária (paginada em 5 itens) */}
      <div
        ref={listTopRef}
        className="scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 min-w-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-primary">
              Rotina do dia
            </h2>
            <p className="text-xs text-secondary mt-0.5 tabular-nums">
              {filteredTasks.length} {filteredTasks.length === 1 ? 'bloco programado' : 'blocos programados'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filtrar por período"
            className="flex items-center gap-1 p-1 rounded-xl bg-muted min-w-0 overflow-x-auto no-scrollbar max-w-full"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'morning', label: 'Manhã' },
                { id: 'afternoon', label: 'Tarde' },
                { id: 'evening', label: 'Noite' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={periodFilter === opt.id}
                onClick={() => handleFilterChange(opt.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  periodFilter === opt.id
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {paginatedTasks.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-secondary">
              Nenhuma tarefa de rotina programada para este filtro.
            </p>
            <button
              type="button"
              onClick={onOpenNewTask}
              className="min-h-[44px] px-4 rounded-xl bg-accent font-medium text-sm inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Criar bloco</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] min-w-0">
            {paginatedTasks.map((task) => {
              const doneToday = getCompletedAmountForTaskOnDate(
                checkIns,
                task.id,
                selectedDate
              );
              const isComplete = doneToday >= task.dailyAmount;
              const pct = Math.min(
                100,
                Math.round((doneToday / Math.max(0.1, task.dailyAmount)) * 100)
              );
              const linkedGoal = task.goalId ? goalById.get(task.goalId) : undefined;
              const goalProj = linkedGoal
                ? calculateGoalProjection(linkedGoal, todayKey)
                : null;
              const stepSize = task.dailyAmount >= 20 ? Math.round(task.dailyAmount / 4) : 1;
              const draftVal = customDrafts[task.id] ?? String(doneToday);

              return (
                <div
                  key={task.id}
                  className="py-4 first:pt-1 last:pb-1 space-y-3 min-w-0"
                >
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onLogTaskAmount(
                          task,
                          isComplete ? -doneToday : task.dailyAmount - doneToday,
                          selectedDate
                        )
                      }
                      aria-label={
                        isComplete
                          ? `Desmarcar ${task.title}`
                          : `Concluir ${task.title}`
                      }
                      className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                        isComplete
                          ? 'bg-accent border-accent'
                          : 'bg-surface-elevated border-strong text-secondary hover:border-accent'
                      }`}
                    >
                      <Check className={`w-5 h-5 ${isComplete ? 'opacity-100' : 'opacity-35'}`} />
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          isComplete ? 'text-secondary line-through' : 'text-primary'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-secondary mt-1">
                        <span>{PERIOD_LABELS[task.period]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {formatNumberCompact(doneToday)}/{formatNumberCompact(task.dailyAmount)}{' '}
                          {task.unit}
                        </span>
                        {goalProj && linkedGoal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-accent-secondary tabular-nums">
                              {goalProj.remaining > 0
                                ? `Faltam ${formatNumberCompact(goalProj.remaining)} ${linkedGoal.unit}`
                                : 'Meta concluída'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenEditTask(task)}
                      aria-label={`Editar ${task.title}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-elevated shrink-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Barra de progresso + Stepper responsivo sem overflow horizontal */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pl-0 sm:pl-14 min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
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
                          const dec = Math.min(doneToday, stepSize);
                          if (dec > 0) {
                            onLogTaskAmount(task, -dec, selectedDate);
                            setCustomDrafts((prev) => {
                              const copy = { ...prev };
                              delete copy[task.id];
                              return copy;
                            });
                          }
                        }}
                        disabled={doneToday <= 0}
                        aria-label={`Diminuir ${task.title}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-elevated border border-subtle flex items-center justify-center text-primary disabled:opacity-35 shrink-0"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        aria-label={`Quantidade feita de ${task.title}`}
                        value={draftVal}
                        onChange={(e) =>
                          setCustomDrafts((prev) => ({
                            ...prev,
                            [task.id]: e.target.value,
                          }))
                        }
                        onBlur={() => {
                          const parsed = Number(draftVal.replace(',', '.'));
                          if (Number.isFinite(parsed) && parsed >= 0) {
                            const delta = Number((parsed - doneToday).toFixed(2));
                            if (delta !== 0) {
                              onLogTaskAmount(task, delta, selectedDate);
                            }
                          }
                          setCustomDrafts((prev) => {
                            const copy = { ...prev };
                            delete copy[task.id];
                            return copy;
                          });
                        }}
                        className="flex-1 min-w-0 w-0 min-h-[44px] px-2 text-center font-mono-num text-sm rounded-xl bg-surface-elevated border border-subtle text-primary focus:outline-none focus:border-accent"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          onLogTaskAmount(task, stepSize, selectedDate);
                          setCustomDrafts((prev) => {
                            const copy = { ...prev };
                            delete copy[task.id];
                            return copy;
                          });
                        }}
                        aria-label={`Aumentar ${task.title}`}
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
          totalItems={filteredTasks.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          scrollTargetRef={listTopRef}
        />
      </div>
    </section>
  );
}
