import type { CheckInLog, Goal, MotivationTone } from '../types';
import { formatNumberCompact, toLocalDateKey } from '../utils/dates';
import {
  getCompletedAmountForGoalOnDate,
  getGoalsForDate,
  isGoalCompletedOnDate,
} from '../utils/routineEngine';

export const TONE_META: Record<
  MotivationTone,
  { label: string; description: string }
> = {
  encouraging: {
    label: 'Direto e encorajador',
    description: 'Mensagens curtas, positivas e focadas no próximo passo.',
  },
  coach: {
    label: 'Treinador',
    description: 'Foco firme em disciplina, ritmo e constância diária.',
  },
  calm: {
    label: 'Calmo e reflexivo',
    description: 'Constância serena, celebrando pequenos avanços sem pressão.',
  },
};

export function buildPersonalizedNotificationMessage(
  tone: MotivationTone,
  goals: Goal[],
  checkIns: CheckInLog[],
  pendingTodayCount: number,
  linkedGoalId: string | null = null
): { title: string; body: string } {
  const todayKey = toLocalDateKey();
  const todayGoals = getGoalsForDate(goals, todayKey);
  const focusGoal =
    (linkedGoalId ? goals.find((g) => g.id === linkedGoalId && g.enabled) : null) ??
    todayGoals.find((g) => !isGoalCompletedOnDate(g, checkIns, todayKey)) ??
    todayGoals[0] ??
    null;

  if (!focusGoal) {
    return {
      title: 'Impulso — Hora do foco',
      body:
        tone === 'coach'
          ? 'Cadastre sua próxima meta diária e mantenha a disciplina ativa.'
          : tone === 'calm'
            ? 'Tire um minuto para definir um hábito simples para hoje.'
            : 'Que tal criar uma nova meta para dar ritmo ao seu dia?',
    };
  }

  const doneToday = getCompletedAmountForGoalOnDate(checkIns, focusGoal.id, todayKey);
  const remainingToday = Math.max(
    0,
    Number((focusGoal.targetValue - doneToday).toFixed(2))
  );
  const remText = `${formatNumberCompact(remainingToday)} ${focusGoal.unit}`;
  const targetText = `${formatNumberCompact(focusGoal.targetValue)} ${focusGoal.unit}`;

  if (tone === 'coach') {
    return {
      title: `Foco em ${focusGoal.title}`,
      body:
        remainingToday > 0
          ? `Faltam ${remText} hoje (${pendingTodayCount} meta${pendingTodayCount > 1 ? 's' : ''} pendente${pendingTodayCount > 1 ? 's' : ''}). Feche sua cota e mantenha a sequência.`
          : `Meta do dia batida (${targetText})! Mantenha o padrão alto amanhã.`,
    };
  }

  if (tone === 'calm') {
    return {
      title: `Pausa para ${focusGoal.title}`,
      body:
        remainingToday > 0
          ? `Restam ${remText} no seu dia. Reserve um momento tranquilo para avançar um pouco.`
          : `Você já completou ${targetText} hoje. Aproveite sua constância com leveza.`,
    };
  }

  return {
    title: `Seu impulso de hoje: ${focusGoal.title}`,
    body:
      remainingToday > 0
        ? `Faltam apenas ${remText} para concluir hoje. Vamos fechar esse passo!`
        : `Parabéns! Você já concluiu ${focusGoal.title} hoje (${focusGoal.completedDates.length} dias no total).`,
  };
}
