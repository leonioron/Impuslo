import {
  BookOpen,
  Briefcase,
  Flame,
  HeartPulse,
  Star,
  Wallet,
} from 'lucide-react';
import type { GoalCategory } from '../types';
import { CATEGORY_LABELS } from '../utils/routineEngine';

const CATEGORY_VAR: Record<GoalCategory, string> = {
  estudo: 'var(--cat-blue)',
  saude: 'var(--cat-mint)',
  habito: 'var(--cat-coral)',
  carreira: 'var(--cat-orange)',
  financas: 'var(--cat-mint)',
  pessoal: 'var(--cat-purple)',
};

function CategoryIcon({ category }: { category: GoalCategory }) {
  switch (category) {
    case 'estudo':
      return <BookOpen className="w-3.5 h-3.5" />;
    case 'saude':
      return <HeartPulse className="w-3.5 h-3.5" />;
    case 'habito':
      return <Flame className="w-3.5 h-3.5" />;
    case 'carreira':
      return <Briefcase className="w-3.5 h-3.5" />;
    case 'financas':
      return <Wallet className="w-3.5 h-3.5" />;
    case 'pessoal':
    default:
      return <Star className="w-3.5 h-3.5" />;
  }
}

interface CategoryBadgeProps {
  category: GoalCategory;
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  const color = CATEGORY_VAR[category];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
      <span
        className="w-6 h-6 rounded-[10px] inline-flex items-center justify-center shrink-0 border"
        style={{
          color,
          backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`,
          borderColor: `color-mix(in srgb, ${color} 35%, transparent)`,
        }}
        aria-hidden="true"
      >
        <CategoryIcon category={category} />
      </span>
      <span style={{ color }}>{CATEGORY_LABELS[category]}</span>
    </span>
  );
}
