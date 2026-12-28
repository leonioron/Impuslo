import { useId, useState } from 'react';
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
  const gradId = useId();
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
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--ring-start)" />
            <stop offset="60%" stopColor="var(--ring-mid)" />
            <stop offset="100%" stopColor="var(--ring-end)" />
          </linearGradient>
        </defs>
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
          stroke={`url(#${gradId})`}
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
            className={`font-mono-num font-bold text-secondary leading-tight ${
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
        <div className="surface-inset px-4 py-3 flex items-baseline justify-between gap-3 mb-4 min-w-0">
          <div className="min-w-0">
            <span className="text-xs font-bold text-secondary">
              {activePoint.shortDay} · {activePoint.label}
            </span>
            <p className="font-mono-num text-xl font-bold text-primary mt-0.5">
              {activePoint.completionRate}% concluído
            </p>
          </div>
          <span className="font-mono-num text-xs font-bold text-accent-strong whitespace-nowrap shrink-0">
            {activePoint.completedTasks}/{activePoint.totalTasks} metas
          </span>
        </div>
      )}

      <div
        className="grid gap-1 items-end h-44 pt-1 min-w-0"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, points.length)}, minmax(0, 1fr))`,
        }}
      >
        {points.map((pt, idx) => {
          const isSelected = idx === safeIdx;
          const barHeight = Math.max(10, pt.completionRate);
          const barColor =
            pt.completionRate >= 100
              ? 'linear-gradient(180deg, #27B37E 0%, #16805A 100%)'
              : pt.completionRate >= 50
                ? 'linear-gradient(180deg, #FACC15 0%, #D99B06 100%)'
                : 'linear-gradient(180deg, #F05252 0%, #C81E1E 100%)';
          const barBorderColor =
            pt.completionRate >= 100
              ? '#116345'
              : pt.completionRate >= 50
                ? '#A16207'
                : '#991B1B';

          return (
            <button
              key={pt.date}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`${pt.shortDay} ${pt.label}: ${pt.completionRate}%`}
              aria-pressed={isSelected}
              className="flex flex-col items-center justify-end h-full min-w-0 px-0.5 py-1.5 rounded-[12px] transition-all duration-200 focus-visible:outline-none"
              style={
                isSelected
                  ? {
                      backgroundColor:
                        'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
                      border: '2px solid var(--accent-primary)',
                      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                    }
                  : {
                      border: '2px solid transparent',
                    }
              }
            >
              {/* Indicador superior da barra selecionada */}
              <span
                className="w-1.5 h-1.5 rounded-full mb-1 shrink-0 transition-opacity duration-200"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  opacity: isSelected ? 1 : 0,
                }}
                aria-hidden="true"
              />

              <div className="w-full flex-1 flex items-end justify-center pb-1.5 min-w-0">
                <div
                  className="w-full max-w-[26px] rounded-t-[8px] transition-all duration-200"
                  style={{
                    height: `${barHeight}%`,
                    background: barColor,
                    border: isSelected
                      ? '2px solid var(--text-primary)'
                      : `1px solid ${barBorderColor}`,
                    boxShadow: isSelected
                      ? '0 3px 8px rgba(0, 0, 0, 0.22)'
                      : undefined,
                    opacity: isSelected ? 1 : 0.85,
                  }}
                />
              </div>
              <span
                className={`text-[10px] font-mono-num truncate w-full text-center rounded-[6px] py-0.5 leading-none transition-colors ${
                  isSelected ? 'font-bold' : 'text-secondary'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }
                    : undefined
                }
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
