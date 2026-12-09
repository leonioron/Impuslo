import { useState } from 'react';
import type { DailyProgressPoint, Goal } from '../types';
import { formatNumberCompact } from '../utils/dates';
import { calculateGoalProjection, CATEGORY_LABELS } from '../utils/routineEngine';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percent,
  size = 128,
  strokeWidth = 10,
  label,
  sublabel,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-label={`Progresso de ${clamped}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--chart-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="font-mono-num font-bold text-2xl text-primary leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[11px] text-secondary mt-1 leading-tight">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

interface DailyRhythmBarChartProps {
  points: DailyProgressPoint[];
}

export function DailyRhythmBarChart({ points }: DailyRhythmBarChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(
    Math.max(0, points.length - 1)
  );
  const safeIdx = Math.min(selectedIndex, Math.max(0, points.length - 1));
  const activePoint = points[safeIdx];

  return (
    <div className="min-w-0">
      {activePoint && (
        <div className="flex items-baseline justify-between gap-3 mb-4 min-w-0">
          <div className="min-w-0">
            <span className="text-xs text-secondary">
              {activePoint.shortDay} · {activePoint.label}
            </span>
            <p className="font-mono-num text-xl font-bold text-primary mt-0.5">
              {activePoint.completionRate}% concluído
            </p>
          </div>
          <span className="text-xs text-secondary tabular-nums whitespace-nowrap shrink-0">
            {activePoint.completedTasks}/{activePoint.totalTasks} tarefas
          </span>
        </div>
      )}

      <div
        className="grid gap-1.5 items-end h-36 pt-2 min-w-0"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, points.length)}, minmax(0, 1fr))`,
        }}
      >
        {points.map((pt, idx) => {
          const isSelected = idx === safeIdx;
          const barHeight = Math.max(8, pt.completionRate);
          const reachedFull = pt.completionRate >= 100;

          return (
            <button
              key={pt.date}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`${pt.shortDay} ${pt.label}: ${pt.completionRate}%`}
              className="flex flex-col items-center justify-end h-full min-w-0 group focus-visible:outline-none"
            >
              <div className="w-full flex-1 flex items-end justify-center pb-2 min-w-0">
                <div
                  className="w-full max-w-[26px] rounded-t-lg transition-all duration-200"
                  style={{
                    height: `${barHeight}%`,
                    backgroundColor: isSelected
                      ? 'var(--accent-primary)'
                      : reachedFull
                        ? 'var(--accent-secondary)'
                        : pt.completionRate > 0
                          ? 'var(--accent-soft)'
                          : 'var(--chart-bar-muted)',
                    border: isSelected
                      ? '1px solid var(--accent-secondary)'
                      : '1px solid transparent',
                  }}
                />
              </div>
              <span
                className={`text-[10px] font-mono-num truncate w-full text-center ${
                  isSelected ? 'text-primary font-semibold' : 'text-muted'
                }`}
              >
                {points.length <= 7 ? pt.shortDay : pt.label.slice(0, 2)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface GoalRemainingBarsProps {
  goals: Goal[];
  todayKey: string;
}

export function GoalRemainingBars({ goals, todayKey }: GoalRemainingBarsProps) {
  if (goals.length === 0) {
    return (
      <p className="text-sm text-secondary py-6 text-center">
        Cadastre sua primeira meta para visualizar o comparativo de evolução.
      </p>
    );
  }

  return (
    <div className="divide-y divide-[var(--border-subtle)] min-w-0">
      {goals.map((goal) => {
        const proj = calculateGoalProjection(goal, todayKey);
        const paceText =
          proj.paceStatus === 'completed'
            ? 'Concluída'
            : proj.paceStatus === 'ahead'
              ? 'Adiantada'
              : proj.paceStatus === 'on_track'
                ? 'No ritmo'
                : proj.paceStatus === 'overdue'
                  ? 'Prazo vencido'
                  : 'Pedindo reforço';

        return (
          <div key={goal.id} className="py-3.5 first:pt-0 last:pb-0 min-w-0">
            <div className="flex items-baseline justify-between gap-2 min-w-0">
              <p className="text-sm font-medium text-primary truncate min-w-0">
                {goal.title}
              </p>
              <span className="font-mono-num text-sm font-semibold text-accent shrink-0">
                {proj.percent}%
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-secondary mt-1">
              <span>{CATEGORY_LABELS[goal.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {proj.remaining > 0
                  ? `Faltam ${formatNumberCompact(proj.remaining)} ${goal.unit}`
                  : 'Alvo alcançado'}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  proj.paceStatus === 'overdue'
                    ? 'text-danger'
                    : proj.paceStatus === 'needs_focus'
                      ? 'text-warning'
                      : 'text-accent-secondary'
                }
              >
                {paceText}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden mt-2.5 flex">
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
        );
      })}
    </div>
  );
}
