import type { Goal, ImpulsoData, WeekdayIndex } from '../types';
import { ALL_WEEKDAYS, toLocalDateKey } from './dates';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateGoalForm(input: {
  title: string;
  targetValue: number;
  unit: string;
  activeDays: WeekdayIndex[];
}): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Informe um título para a meta.' };
  }
  if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) {
    return { valid: false, error: 'A quantidade diária precisa ser maior que zero.' };
  }
  if (!input.unit.trim()) {
    return { valid: false, error: 'Informe a unidade de medida (ex.: páginas, km, min).' };
  }
  if (input.activeDays.length === 0) {
    return { valid: false, error: 'Selecione ao menos um dia da semana.' };
  }
  return { valid: true };
}

export function validateReminderForm(input: {
  time: string;
  label: string;
  activeDays: WeekdayIndex[];
}): ValidationResult {
  if (!/^\d{2}:\d{2}$/.test(input.time)) {
    return { valid: false, error: 'Informe um horário válido (HH:mm).' };
  }
  if (!input.label.trim()) {
    return { valid: false, error: 'Informe um título curto para o lembrete.' };
  }
  if (input.activeDays.length === 0) {
    return { valid: false, error: 'Selecione ao menos um dia para o aviso.' };
  }
  return { valid: true };
}

export function normalizeGoal(raw: Partial<Goal>): Goal {
  const today = toLocalDateKey();
  const nowIso = new Date().toISOString();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `goal_${Date.now()}`,
    title: typeof raw.title === 'string' ? raw.title : 'Meta sem título',
    category:
      raw.category === 'saude' ||
      raw.category === 'estudo' ||
      raw.category === 'carreira' ||
      raw.category === 'financas' ||
      raw.category === 'habito' ||
      raw.category === 'pessoal'
        ? raw.category
        : 'pessoal',
    targetValue:
      typeof raw.targetValue === 'number' && raw.targetValue > 0
        ? raw.targetValue
        : 1,
    unit: typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit : 'vez',
    startDate:
      typeof raw.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)
        ? raw.startDate
        : today,
    activeDays:
      Array.isArray(raw.activeDays) && raw.activeDays.length > 0
        ? raw.activeDays
        : [...ALL_WEEKDAYS],
    completedDates: Array.isArray(raw.completedDates)
      ? Array.from(new Set(raw.completedDates.filter((d) => typeof d === 'string')))
      : [],
    enabled: raw.enabled !== false,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso,
  };
}

export function parseAndValidateBackupJson(rawText: string): {
  data?: ImpulsoData;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<ImpulsoData>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'O JSON informado não possui um objeto válido.' };
    }
    if (!Array.isArray(parsed.goals)) {
      return {
        error: 'Arquivo incompatível: falta a lista de metas.',
      };
    }

    const sanitized: ImpulsoData = {
      version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
      goals: parsed.goals.map((g) => normalizeGoal(g)),
      checkIns: Array.isArray(parsed.checkIns)
        ? parsed.checkIns.filter((c) => c && typeof c.goalId === 'string')
        : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      settings: {
        theme:
          parsed.settings?.theme === 'cream' ||
          parsed.settings?.theme === 'dark' ||
          parsed.settings?.theme === 'soft' ||
          parsed.settings?.theme === 'colorful'
            ? parsed.settings.theme
            : 'soft',
        tone:
          parsed.settings?.tone === 'coach' ||
          parsed.settings?.tone === 'calm' ||
          parsed.settings?.tone === 'encouraging'
            ? parsed.settings.tone
            : 'encouraging',
        notificationsEnabled: Boolean(parsed.settings?.notificationsEnabled),
        userName:
          typeof parsed.settings?.userName === 'string'
            ? parsed.settings.userName
            : '',
      },
    };

    return { data: sanitized };
  } catch {
    return { error: 'Não foi possível ler o JSON. Verifique a formatação.' };
  }
}
