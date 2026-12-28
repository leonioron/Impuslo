import { useState } from 'react';
import type { DailyProgressPoint } from '../types';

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
  const isCompact = size <= 96;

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
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1.5">
        <span
          className={`font-mono-num font-bold text-primary leading-none ${
            isCompact ? 'text-base' : 'text-2xl'
          }`}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span
            className={`font-mono-num text-secondary leading-tight ${
              isCompact ? 'text-[10px] mt-0.5' : 'text-[11px] mt-1'
            }`}
          >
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
            {activePoint.completedTasks}/{activePoint.totalTasks} metas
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
