import { useMemo, useState } from 'react';
import { Flame, TrendingUp } from 'lucide-react';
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
        <div className="lg:col-span-5 surface-card p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
          <h1 className="text-xl font-extrabold text-primary">Sua evolução</h1>

          <div className="flex-1 flex items-center justify-center gap-8 sm:gap-10 py-2 min-w-0">
            <div className="flex flex-col items-center text-center min-w-0">
              <span className="text-xs font-bold text-secondary flex items-center gap-1.5">
                <span
                  className="w-6 h-6 rounded-[10px] inline-flex items-center justify-center shrink-0"
                  style={{
                    color: 'var(--cat-orange)',
                    backgroundColor:
                      'color-mix(in srgb, var(--cat-orange) 16%, transparent)',
                  }}
                >
                  <Flame className="w-3.5 h-3.5" />
                </span>
                Sequência
              </span>
              <p className="font-mono-num text-2xl font-bold text-primary mt-1.5 leading-none">
                {streak} {streak === 1 ? 'dia' : 'dias'}
              </p>
            </div>

            <ProgressRing
              percent={summary.percent}
              size={118}
              strokeWidth={10}
              sublabel="hoje"
            />
          </div>
        </div>

        {/* Gráfico de Constância Diária */}
        <div className="lg:col-span-7 surface-card p-5 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 divider-dotted-b min-w-0">
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-primary flex items-center gap-2">
                <span
                  className="w-7 h-7 rounded-[10px] inline-flex items-center justify-center shrink-0"
                  style={{
                    color: 'var(--cat-blue)',
                    backgroundColor: 'color-mix(in srgb, var(--cat-blue) 16%, transparent)',
                  }}
                >
                  <TrendingUp className="w-4 h-4" />
                </span>
                <span>Ritmo diário</span>
              </h2>
              <p className="text-xs font-medium text-secondary mt-1 tabular-nums">
                Constância média: {avgConsistency}% nos últimos {windowDays} dias
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Janela do gráfico"
              className="flex items-center gap-1.5 shrink-0"
            >
              {([7, 14] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  role="tab"
                  aria-selected={windowDays === days}
                  onClick={() => setWindowDays(days)}
                  className={`min-h-[40px] px-3.5 text-xs font-mono-num font-bold whitespace-nowrap transition-all ${
                    windowDays === days ? 'chip-active' : 'chip-inactive'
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
