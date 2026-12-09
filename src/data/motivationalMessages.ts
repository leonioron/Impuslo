import type { Goal, MotivationTone } from '../types';
import { formatNumberCompact } from '../utils/dates';
import { calculateGoalProjection } from '../utils/routineEngine';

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
    description: 'Foco firme em disciplina, ritmo e cumprimento do prazo.',
  },
  calm: {
    label: 'Calmo e reflexivo',
    description: 'Constância serena, celebrando pequenos avanços sem pressão.',
  },
};

export function getDailyMotivationalHeadline(
  tone: MotivationTone,
  completionRate: number,
  streak: number,
  userName: string
): { title: string; subtitle: string } {
  const prefix = userName.trim() ? `${userName.trim()}, ` : '';

  if (completionRate >= 100) {
    if (tone === 'coach') {
      return {
        title: `${prefix}dia fechado com 100% de execução.`,
        subtitle:
          streak > 1
            ? `${streak} dias seguidos mantendo o padrão alto.`
            : 'Excelente disciplina hoje. Amanhã você eleva ainda mais.',
      };
    }
    if (tone === 'calm') {
      return {
        title: `${prefix}você cumpriu o combinado de hoje.`,
        subtitle:
          streak > 1
            ? `${streak} dias de constância construídos com calma.`
            : 'Aproveite o descanso com a mente tranquila.',
      };
    }
    return {
      title: `${prefix}rotina de hoje concluída!`,
      subtitle:
        streak > 1
          ? `Sequência ativa de ${streak} dias. Continue nesse ritmo.`
          : 'Cada dia concluído aproxima suas grandes metas.',
    };
  }

  if (completionRate >= 50) {
    if (tone === 'coach') {
      return {
        title: `${prefix}mais da metade já foi. Termine forte.`,
        subtitle: 'Não deixe o dia terminar sem fechar o restante da sua cota.',
      };
    }
    if (tone === 'calm') {
      return {
        title: `${prefix}o seu dia já ganhou ótimo ritmo.`,
        subtitle: 'Falta pouco para concluir o que você planejou hoje.',
      };
    }
    return {
      title: `${prefix}você já passou da metade hoje!`,
      subtitle: 'Mais um pequeno bloco e sua meta diária estará completa.',
    };
  }

  if (tone === 'coach') {
    return {
      title: `${prefix}hora de colocar o plano em movimento.`,
      subtitle: 'Comece pela primeira tarefa agora e garanta seu ritmo do dia.',
    };
  }
  if (tone === 'calm') {
    return {
      title: `${prefix}um passo pequeno já muda o dia.`,
      subtitle: 'Escolha uma tarefa simples agora e deixe a constância agir.',
    };
  }
  return {
    title: `${prefix}pronto para dar o primeiro impulso hoje?`,
    subtitle: 'Pequenas ações consistentes vencem grandes metas no prazo.',
  };
}

export function buildPersonalizedNotificationMessage(
  tone: MotivationTone,
  goals: Goal[],
  pendingTodayCount: number,
  linkedGoalId: string | null = null
): { title: string; body: string } {
  const activeGoals = goals.filter((g) => g.status === 'active');
  const focusGoal =
    (linkedGoalId ? activeGoals.find((g) => g.id === linkedGoalId) : null) ??
    activeGoals[0] ??
    null;

  if (!focusGoal) {
    return {
      title: 'Impulso — Hora do foco',
      body:
        tone === 'coach'
          ? 'Defina sua próxima meta e mantenha a disciplina ativa.'
          : tone === 'calm'
            ? 'Tire um minuto para revisar seus próximos objetivos.'
            : 'Que tal registrar uma nova meta para dar ritmo à sua semana?',
    };
  }

  const proj = calculateGoalProjection(focusGoal);
  const remText = `${formatNumberCompact(proj.remaining)} ${focusGoal.unit}`;
  const quotaText = `${formatNumberCompact(proj.suggestedDailyQuota)} ${focusGoal.unit}`;

  if (tone === 'coach') {
    return {
      title: `Foco em ${focusGoal.title}`,
      body:
        pendingTodayCount > 0
          ? `Faltam ${remText} no total. Garanta ${quotaText} hoje (${pendingTodayCount} pendente${pendingTodayCount > 1 ? 's' : ''}) para segurar o prazo.`
          : `Faltam ${remText} para fechar essa meta. Mantenha a pressão positiva!`,
    };
  }

  if (tone === 'calm') {
    return {
      title: `Pausa para ${focusGoal.title}`,
      body:
        pendingTodayCount > 0
          ? `Restam ${remText}. Que tal dedicar um momento tranquilo para ${quotaText} hoje?`
          : `Você já avançou bem hoje. Restam ${remText} até concluir ${focusGoal.title}.`,
    };
  }

  return {
    title: `Seu impulso de hoje: ${focusGoal.title}`,
    body:
      pendingTodayCount > 0
        ? `Você já chegou a ${proj.percent}%! Com ${quotaText} hoje você diminui os ${remText} restantes.`
        : `Ótimo progresso (${proj.percent}%). Faltam apenas ${remText} para concluir!`,
  };
}
