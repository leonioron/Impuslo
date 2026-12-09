import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { RefObject } from 'react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  scrollTargetRef?: RefObject<HTMLElement | null>;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize = 5,
  onPageChange,
  scrollTargetRef,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const handleMove = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === safePage) return;
    onPageChange(clamped);
    window.requestAnimationFrame(() => {
      if (scrollTargetRef?.current) {
        scrollTargetRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  return (
    <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-subtle min-w-0">
      <span className="text-xs text-secondary tabular-nums truncate">
        {startItem}–{endItem} de {totalItems}
      </span>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => handleMove(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Página anterior"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-subtle bg-surface-elevated text-primary disabled:opacity-35 transition-opacity"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <span className="font-mono-num text-xs text-primary px-2 whitespace-nowrap">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => handleMove(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Próxima página"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-subtle bg-surface-elevated text-primary disabled:opacity-35 transition-opacity"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
