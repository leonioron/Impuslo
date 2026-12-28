export type AppTheme = 'cream' | 'dark' | 'soft' | 'colorful';

export type MotivationTone = 'encouraging' | 'coach' | 'calm';

export type TabId = 'today' | 'goals' | 'progress' | 'settings';

export type GoalCategory =
  | 'saude'
  | 'estudo'
  | 'carreira'
  | 'financas'
  | 'habito'
  | 'pessoal';

/** 0 = Domingo, 1 = Segunda, ..., 6 = Sábado */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  targetValue: number;
  unit: string;
  startDate: string; // YYYY-MM-DD (local) — dia em que a meta passou a valer
  activeDays: WeekdayIndex[];
  completedDates: string[]; // Datas locais (YYYY-MM-DD) em que a meta foi concluída
  enabled: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CheckInLog {
  id: string;
  date: string; // YYYY-MM-DD (local)
  goalId: string;
  title: string;
  amount: number;
  unit: string;
  timestamp: string;
}

export interface ReminderSchedule {
  id: string;
  time: string; // HH:mm
  label: string;
  activeDays: WeekdayIndex[];
  enabled: boolean;
  goalId: string | null;
}

export interface AppSettings {
  theme: AppTheme;
  tone: MotivationTone;
  notificationsEnabled: boolean;
  userName: string;
}

export interface ImpulsoData {
  version: string;
  exportedAt?: string;
  goals: Goal[];
  checkIns: CheckInLog[];
  reminders: ReminderSchedule[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'success' | 'info' | 'warning' | 'error';
}

export interface DailyProgressPoint {
  date: string;
  label: string;
  shortDay: string;
  completedTasks: number;
  totalTasks: number;
  completionRate: number;
  checkInCount: number;
}
