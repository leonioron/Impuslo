import type { WeekdayIndex } from '../types';

/**
 * Formata uma Date para YYYY-MM-DD usando estritamente o fuso horário local,
 * evitando desvios de UTC ao converter com toISOString().
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Converte YYYY-MM-DD para Date ao meio-dia local (evita transições de horário de verão).
 */
export function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, offset: number): string {
  const dt = parseLocalDate(dateKey);
  dt.setDate(dt.getDate() + offset);
  return toLocalDateKey(dt);
}

export function diffDaysLocal(fromKey: string, toKey: string): number {
  const from = parseLocalDate(fromKey);
  const to = parseLocalDate(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function getWeekdayIndex(dateKey: string): WeekdayIndex {
  return parseLocalDate(dateKey).getDay() as WeekdayIndex;
}

export function countActiveDaysBetween(
  fromKey: string,
  toKey: string,
  activeDays: WeekdayIndex[]
): number {
  const totalDays = diffDaysLocal(fromKey, toKey);
  if (totalDays < 0) return 0;
  if (activeDays.length === 0) return Math.max(1, totalDays + 1);

  const activeSet = new Set(activeDays);
  let count = 0;
  for (let i = 0; i <= totalDays; i++) {
    const dayKey = addDays(fromKey, i);
    if (activeSet.has(getWeekdayIndex(dayKey))) {
      count += 1;
    }
  }
  return count;
}

export const WEEKDAY_SHORT: Record<WeekdayIndex, string> = {
  0: 'D',
  1: 'S',
  2: 'T',
  3: 'Q',
  4: 'Q',
  5: 'S',
  6: 'S',
};

export const WEEKDAY_LABELS: Record<WeekdayIndex, string> = {
  0: 'Dom',
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
};

export const ALL_WEEKDAYS: WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6];

export function formatShortDateBR(dateKey: string): string {
  const dt = parseLocalDate(dateKey);
  const day = String(dt.getDate()).padStart(2, '0');
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export function formatFullDateBR(dateKey: string): string {
  const dt = parseLocalDate(dateKey);
  const day = String(dt.getDate()).padStart(2, '0');
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const year = dt.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatTimeNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function getLastNDays(n: number, anchorDateKey: string = toLocalDateKey()): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(addDays(anchorDateKey, -i));
  }
  return days;
}

export function formatNumberCompact(value: number): string {
  if (Number.isInteger(value)) {
    return value.toLocaleString('pt-BR');
  }
  return Number(value.toFixed(1)).toLocaleString('pt-BR');
}
