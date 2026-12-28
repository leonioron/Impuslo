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
        <defs>
          <linearGradient id="logoRingAccent" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ring-start)" />
            <stop offset="100%" stopColor="var(--ring-end)" />
          </linearGradient>
        </defs>
        <rect
          width="64"
          height="64"
          rx="14"
          fill="var(--input-bg)"
          stroke="var(--border-card)"
          strokeWidth="3"
        />
        <circle cx="32" cy="32" r="18" stroke="var(--chart-track)" strokeWidth="4" />
        <path
          d="M 32 14 A 18 18 0 1 1 15.5 39"
          stroke="url(#logoRingAccent)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 24 39 L 30.5 27.5 L 35.5 33.5 L 43 21.5"
          stroke="var(--cat-mint)"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 38 21.5 L 43.2 21.3 L 43.2 26.5"
          stroke="var(--cat-mint)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex items-baseline gap-2 min-w-0 whitespace-nowrap">
        <span className="font-extrabold tracking-tight text-base text-primary">
          Impulso
        </span>
        {!compact && (
          <span className="font-mono-num text-xs font-bold text-secondary">
            v{APP_VERSION}
          </span>
        )}
      </div>
    </div>
  );
}
