import type {
  CheckInLog,
  DailyProgressPoint,
  Goal,
  GoalCategory,
} from '../types';
import {
  addDays,
  formatShortDateBR,
  getLastNDays,
  getWeekdayIndex,
  toLocalDateKey,
  WEEKDAY_LABELS,
} from './dates';

export const CATEGORY_LABELS: Record<GoalCategory, string> = {
  saude: 'Saúde',
  estudo: 'Estudo',
  carreira: 'Carreira',
  financas: 'Finanças',
  habito: 'Hábito',
  pessoal: 'Pessoal',
};

/**
 * Retorna as metas ativas para uma data específica.
 * A meta vale a partir do dia em que foi criada (startDate) e reaparece
 * automaticamente em todos os novos dias compatíveis com activeDays.
 */
export function getGoalsForDate(goals: Goal[], dateKey: string): Goal[] {
  const weekday = getWeekdayIndex(dateKey);

  return goals.filter((goal) => {
    if (!goal.enabled) return false;
    if (goal.startDate && dateKey < goal.startDate) return false;
    return goal.activeDays.includes(weekday);
  });
}

export function getCompletedAmountForGoalOnDate(
  checkIns: CheckInLog[],
  goalId: string,
  dateKey: string
): number {
  const total = checkIns
    .filter((log) => log.goalId === goalId && log.date === dateKey)
    .reduce((sum, log) => sum + log.amount, 0);
  return Math.max(0, Number(total.toFixed(2)));
}

export function isGoalCompletedOnDate(
  goal: Goal,
  checkIns: CheckInLog[],
  dateKey: string
): boolean {
  if (goal.completedDates.includes(dateKey)) return true;
  const done = getCompletedAmountForGoalOnDate(checkIns, goal.id, dateKey);
  return done >= goal.targetValue;
}

export function getLastCompletedDate(goal: Goal): string | null {
  if (goal.completedDates.length === 0) return null;
  return [...goal.completedDates].sort((a, b) => b.localeCompare(a))[0] ?? null;
}

export function calculateDailySeries(
  daysCount: number,
  goals: Goal[],
  checkIns: CheckInLog[],
  todayKey: string = toLocalDateKey()
): DailyProgressPoint[] {
  const dayKeys = getLastNDays(daysCount, todayKey);

  return dayKeys.map((dateKey) => {
    const scheduled = getGoalsForDate(goals, dateKey);
    const dayLogs = checkIns.filter((c) => c.date === dateKey && c.amount > 0);

    let completedTasks = 0;
    for (const goal of scheduled) {
      if (isGoalCompletedOnDate(goal, checkIns, dateKey)) {
        completedTasks += 1;
      }
    }

    const totalTasks = scheduled.length;
    const completionRate =
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : dayLogs.length > 0
          ? 100
          : 0;

    return {
      date: dateKey,
      label: formatShortDateBR(dateKey),
      shortDay: WEEKDAY_LABELS[getWeekdayIndex(dateKey)],
      completedTasks,
      totalTasks,
      completionRate,
      checkInCount: dayLogs.length,
    };
  });
}

/**
 * Calcula a sequência atual (streak) de dias consecutivos com ao menos 1 conclusão ou avanço.
 */
export function calculateCurrentStreak(
  goals: Goal[],
  checkIns: CheckInLog[],
  todayKey: string = toLocalDateKey()
): number {
  const daysWithActivity = new Set<string>();
  for (const log of checkIns) {
    if (log.amount > 0) daysWithActivity.add(log.date);
  }
  for (const goal of goals) {
    for (const dt of goal.completedDates) {
      daysWithActivity.add(dt);
    }
  }

  if (daysWithActivity.size === 0) return 0;

  let streak = 0;
  let cursor = daysWithActivity.has(todayKey) ? todayKey : addDays(todayKey, -1);

  while (daysWithActivity.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateTodaySummary(
  goals: Goal[],
  checkIns: CheckInLog[],
  dateKey: string = toLocalDateKey()
): {
  totalForDay: number;
  completedForDay: number;
  pendingForDay: number;
  percent: number;
  totalCompletionsAllTime: number;
} {
  const scheduled = getGoalsForDate(goals, dateKey);
  const completedForDay = scheduled.filter((g) =>
    isGoalCompletedOnDate(g, checkIns, dateKey)
  ).length;
  const totalForDay = scheduled.length;
  const percent =
    totalForDay > 0 ? Math.round((completedForDay / totalForDay) * 100) : 0;

  const totalCompletionsAllTime = goals.reduce(
    (sum, g) => sum + g.completedDates.length,
    0
  );

  return {
    totalForDay,
    completedForDay,
    pendingForDay: Math.max(0, totalForDay - completedForDay),
    percent,
    totalCompletionsAllTime,
  };
}
