import { useMemo, useState } from 'react';
import { Award, Flame, TrendingUp } from 'lucide-react';
import type { CheckInLog, Goal } from '../types';
import { toLocalDateKey } from '../utils/dates';
import {
  calculateCurrentStreak,
  calculateDailySeries,
  calculateTodaySummary,
} from '../utils/routineEngine';
import { DailyRhythmBarChart, ProgressRing } from './Charts';

interface ProgressTabProps {
  goals: Goal[];
  checkIns: CheckInLog[];
}

export function ProgressTab({ goals, checkIns }: ProgressTabProps) {
  const todayKey = toLocalDateKey();
  const [windowDays, setWindowDays] = useState<7 | 14>(7);

  const summary = useMemo(
    () => calculateTodaySummary(goals, checkIns, todayKey),
    [goals, checkIns, todayKey]
  );

  const streak = useMemo(
    () => calculateCurrentStreak(goals, checkIns, todayKey),
    [goals, checkIns, todayKey]
  );

  const series = useMemo(
    () => calculateDailySeries(windowDays, goals, checkIns, todayKey),
    [windowDays, goals, checkIns, todayKey]
  );

  const avgConsistency = useMemo(() => {
    if (series.length === 0) return 0;
    const sum = series.reduce((acc, item) => acc + item.completionRate, 0);
    return Math.round(sum / series.length);
  }, [series]);

  return (
    <section className="pt-8 space-y-6 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        {/* Resumo de Evolução */}
        <div className="lg:col-span-5 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 flex items-center justify-between gap-5 min-w-0">
          <div className="space-y-2 min-w-0">
            <h1 className="text-xl font-bold text-primary">Sua evolução</h1>
            <p className="text-sm text-secondary leading-relaxed">
              {summary.totalForDay === 0
                ? 'Cadastre metas diárias para acompanhar sua constância.'
                : summary.pendingForDay > 0
                  ? `Faltam ${summary.pendingForDay} ${
                      summary.pendingForDay === 1 ? 'meta' : 'metas'
                    } para fechar 100% hoje.`
                  : 'Todas as metas programadas para hoje foram concluídas!'}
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
                  Concluídas hoje
                </span>
                <p className="font-mono-num text-lg font-bold text-primary mt-0.5">
                  {summary.completedForDay}/{summary.totalForDay}
                </p>
              </div>
            </div>
          </div>

          <ProgressRing
            percent={summary.percent}
            size={120}
            strokeWidth={10}
            sublabel="hoje"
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
    </section>
  );
}
