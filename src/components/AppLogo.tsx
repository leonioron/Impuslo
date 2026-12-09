import { APP_VERSION } from '../data/seed';

interface AppLogoProps {
  compact?: boolean;
}

export function AppLogo({ compact = false }: AppLogoProps) {
  return (
    <div className="flex items-center gap-2.5 min-w-0 shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="w-8 h-8 shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill="var(--bg-surface-elevated)"
          stroke="var(--border-subtle)"
          strokeWidth="2"
        />
        <circle
          cx="32"
          cy="32"
          r="19"
          stroke="var(--chart-track)"
          strokeWidth="3.5"
        />
        <path
          d="M 32 13 A 19 19 0 1 1 14.5 39"
          stroke="var(--accent-primary)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 24 39 L 30.5 27 L 35.5 33.5 L 43 21"
          stroke="var(--accent-secondary)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 38 21 L 43.2 20.8 L 43.2 26"
          stroke="var(--accent-secondary)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex items-baseline gap-2 min-w-0 whitespace-nowrap">
        <span className="font-display font-bold tracking-tight text-base text-primary">
          Impulso
        </span>
        {!compact && (
          <span className="font-mono-num text-xs text-muted">
            v{APP_VERSION}
          </span>
        )}
      </div>
    </div>
  );
}
