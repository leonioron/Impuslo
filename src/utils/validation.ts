import type { ImpulsoData, WeekdayIndex } from '../types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateGoalForm(input: {
  title: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string;
  activeDays: WeekdayIndex[];
}): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Informe um título para a meta.' };
  }
  if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) {
    return { valid: false, error: 'O valor alvo precisa ser maior que zero.' };
  }
  if (!Number.isFinite(input.currentValue) || input.currentValue < 0) {
    return { valid: false, error: 'O progresso inicial não pode ser negativo.' };
  }
  if (!input.unit.trim()) {
    return { valid: false, error: 'Informe a unidade de medida (ex.: páginas, km, min).' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.deadline)) {
    return { valid: false, error: 'Escolha uma data limite válida.' };
  }
  if (input.activeDays.length === 0) {
    return { valid: false, error: 'Selecione ao menos um dia da semana.' };
  }
  return { valid: true };
}

export function validateRoutineTaskForm(input: {
  title: string;
  dailyAmount: number;
  unit: string;
  activeDays: WeekdayIndex[];
}): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Informe o nome da tarefa diária.' };
  }
  if (!Number.isFinite(input.dailyAmount) || input.dailyAmount <= 0) {
    return { valid: false, error: 'A cota diária precisa ser maior que zero.' };
  }
  if (!input.unit.trim()) {
    return { valid: false, error: 'Informe a unidade da tarefa.' };
  }
  if (input.activeDays.length === 0) {
    return { valid: false, error: 'Selecione ao menos um dia ativo.' };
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

export function parseAndValidateBackupJson(rawText: string): {
  data?: ImpulsoData;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<ImpulsoData>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'O JSON informado não possui um objeto válido.' };
    }
    if (!Array.isArray(parsed.goals) || !Array.isArray(parsed.routineTasks)) {
      return {
        error: 'Arquivo incompatível: faltam as coleções de metas ou rotina.',
      };
    }

    const sanitized: ImpulsoData = {
      version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
      goals: parsed.goals,
      routineTasks: parsed.routineTasks,
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      settings: {
        theme:
          parsed.settings?.theme === 'light' ||
          parsed.settings?.theme === 'colorful' ||
          parsed.settings?.theme === 'dark'
            ? parsed.settings.theme
            : 'dark',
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
