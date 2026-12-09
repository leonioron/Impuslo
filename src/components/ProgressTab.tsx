import { useMemo, useRef, useState } from 'react';
import { Award, Flame, TrendingUp } from 'lucide-react';
import type { CheckInLog, Goal, RoutineTask } from '../types';
import {
  formatFullDateBR,
  formatNumberCompact,
  toLocalDateKey,
} from '../utils/dates';
import {
  calculateCurrentStreak,
  calculateDailySeries,
  calculateOverallGoalProgress,
} from '../utils/routineEngine';
import {
  DailyRhythmBarChart,
  GoalRemainingBars,
  ProgressRing,
} from './Charts';
import { Pagination } from './Pagination';

interface ProgressTabProps {
  goals: Goal[];
  routineTasks: RoutineTask[];
  checkIns: CheckInLog[];
}

const PAGE_SIZE = 5;

export function ProgressTab({
  goals,
  routineTasks,
  checkIns,
}: ProgressTabProps) {
  const todayKey = toLocalDateKey();
  const [windowDays, setWindowDays] = useState<7 | 14>(7);
  const [goalsPage, setGoalsPage] = useState(1);
  const [logsPage, setLogsPage] = useState(1);

  const goalsListRef = useRef<HTMLDivElement>(null);
  const logsListRef = useRef<HTMLDivElement>(null);

  const overall = useMemo(() => calculateOverallGoalProgress(goals), [goals]);
  const streak = useMemo(
    () => calculateCurrentStreak(checkIns, todayKey),
    [checkIns, todayKey]
  );

  const series = useMemo(
    () =>
      calculateDailySeries(
        windowDays,
        routineTasks,
        goals,
        checkIns,
        todayKey
      ),
    [windowDays, routineTasks, goals, checkIns, todayKey]
  );

  const avgConsistency = useMemo(() => {
    if (series.length === 0) return 0;
    const sum = series.reduce((acc, item) => acc + item.completionRate, 0);
    return Math.round(sum / series.length);
  }, [series]);

  const sortedLogs = useMemo(() => {
    return [...checkIns]
      .filter((log) => log.amount > 0)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [checkIns]);

  const goalsTotalPages = Math.max(1, Math.ceil(goals.length / PAGE_SIZE));
  const safeGoalsPage = Math.min(goalsPage, goalsTotalPages);
  const paginatedGoals = goals.slice(
    (safeGoalsPage - 1) * PAGE_SIZE,
    safeGoalsPage * PAGE_SIZE
  );

  const logsTotalPages = Math.max(1, Math.ceil(sortedLogs.length / PAGE_SIZE));
  const safeLogsPage = Math.min(logsPage, logsTotalPages);
  const paginatedLogs = sortedLogs.slice(
    (safeLogsPage - 1) * PAGE_SIZE,
    safeLogsPage * PAGE_SIZE
  );

  return (
    <section className="pt-8 space-y-6 min-w-0">
      {/* Resumo Motivacional Global */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        <div className="lg:col-span-5 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex items-center justify-between gap-5 min-w-0">
          <div className="space-y-2 min-w-0">
            <h1 className="text-xl font-bold text-primary">Sua evolução</h1>
            <p className="text-sm text-secondary leading-relaxed">
              {overall.remainingPercent > 0
                ? `Falta ${overall.remainingPercent}% na média geral para concluir todas as suas metas.`
                : 'Todas as metas cadastradas foram alcançadas!'}
            </p>
            <div className="pt-2 grid grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0">
                <span className="text-xs text-muted flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-accent shrink-0" />
                  Sequência
                </span>
                <p className="font-mono-num text-lg font-bold text-primary mt-0.5">
                  {streak}d
                </p>
              </div>
              <div className="min-w-0">
                <span className="text-xs text-muted flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-accent-secondary shrink-0" />
                  Concluídas
                </span>
                <p className="font-mono-num text-lg font-bold text-primary mt-0.5">
                  {overall.completedCount}/{goals.length}
                </p>
              </div>
            </div>
          </div>

          <ProgressRing
            percent={overall.averagePercent}
            size={120}
            strokeWidth={10}
            sublabel="média geral"
          />
        </div>

        {/* Gráfico de Constância Diária */}
        <div className="lg:col-span-7 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 min-w-0">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-primary flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent shrink-0" />
                <span>Ritmo diário</span>
              </h2>
              <p className="text-xs text-secondary mt-0.5 tabular-nums">
                Constância média: {avgConsistency}% nos últimos {windowDays} dias
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Janela do gráfico"
              className="flex items-center gap-1 p-1 rounded-xl bg-muted shrink-0"
            >
              {([7, 14] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  role="tab"
                  aria-selected={windowDays === days}
                  onClick={() => setWindowDays(days)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-mono-num font-medium whitespace-nowrap transition-colors ${
                    windowDays === days
                      ? 'bg-surface text-primary shadow-sm'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          <DailyRhythmBarChart points={series} />
        </div>
      </div>

      {/* Comparativo: Progresso vs. Quanto Falta por Meta */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        <div
          ref={goalsListRef}
          className="lg:col-span-7 scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
        >
          <div className="mb-4 min-w-0">
            <h2 className="text-base font-semibold text-primary">
              Quanto falta por meta
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              Compare o realizado com o restante necessário dentro do prazo
            </p>
          </div>

          <GoalRemainingBars goals={paginatedGoals} todayKey={todayKey} />

          <Pagination
            currentPage={safeGoalsPage}
            totalItems={goals.length}
            pageSize={PAGE_SIZE}
            onPageChange={setGoalsPage}
            scrollTargetRef={goalsListRef}
          />
        </div>

        {/* Histórico de Avanços (paginado em 5 itens) */}
        <div
          ref={logsListRef}
          className="lg:col-span-5 scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
        >
          <div className="mb-4 min-w-0">
            <h2 className="text-base font-semibold text-primary">
              Marcos recentes
            </h2>
            <p className="text-xs text-secondary mt-0.5 tabular-nums">
              {sortedLogs.length} {sortedLogs.length === 1 ? 'registro salvo' : 'registros salvos'}
            </p>
          </div>

          {paginatedLogs.length === 0 ? (
            <p className="text-sm text-secondary py-6 text-center">
              Registre sua primeira tarefa concluída para iniciar o histórico.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] min-w-0">
              {paginatedLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 min-w-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-primary truncate">
                      {log.title}
                    </p>
                    <p className="text-xs text-secondary mt-0.5">
                      {formatFullDateBR(log.date)}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-semibold text-accent shrink-0">
                    +{formatNumberCompact(log.amount)} {log.unit}
                  </span>
                </div>
              ))}
            </div>
          )}

          <Pagination
            currentPage={safeLogsPage}
            totalItems={sortedLogs.length}
            pageSize={PAGE_SIZE}
            onPageChange={setLogsPage}
            scrollTargetRef={logsListRef}
          />
        </div>
      </div>
    </section>
  );
}
