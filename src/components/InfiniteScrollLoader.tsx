import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

export const INFINITE_PAGE_SIZE = 10;

interface UseInfiniteScrollResult {
  visibleCount: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Limita a lista para blocos de 10 itens e carrega o próximo lote
 * apenas quando o usuário alcança o final via navegação do scroll,
 * exibindo uma breve animação de carregamento.
 */
export function useInfiniteScroll(
  totalItems: number,
  resetKey: string | number = ''
): UseInfiniteScrollResult {
  const [visibleCount, setVisibleCount] = useState(INFINITE_PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const userScrolledRef = useRef(false);

  useEffect(() => {
    setVisibleCount(INFINITE_PAGE_SIZE);
    setIsLoadingMore(false);
    userScrolledRef.current = false;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [resetKey]);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 8) {
        userScrolledRef.current = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hasMore = visibleCount < totalItems;

  const triggerLoadMore = useCallback(() => {
    if (isLoadingMore || visibleCount >= totalItems) return;
    setIsLoadingMore(true);
    timerRef.current = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(totalItems, prev + INFINITE_PAGE_SIZE));
      setIsLoadingMore(false);
      timerRef.current = null;
    }, 360);
  }, [isLoadingMore, visibleCount, totalItems]);

  useEffect(() => {
    if (!hasMore) return;
    const target = sentinelRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && userScrolledRef.current) {
          triggerLoadMore();
        }
      },
      { rootMargin: '0px 0px 80px 0px', threshold: 0.1 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, triggerLoadMore]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return {
    visibleCount,
    hasMore,
    isLoadingMore,
    sentinelRef,
  };
}

interface InfiniteScrollSentinelProps {
  hasMore: boolean;
  isLoadingMore: boolean;
  visibleCount: number;
  totalItems: number;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
}

export function InfiniteScrollSentinel({
  hasMore,
  isLoadingMore,
  visibleCount,
  totalItems,
  sentinelRef,
}: InfiniteScrollSentinelProps) {
  if (!hasMore && !isLoadingMore) return null;

  return (
    <div
      ref={sentinelRef}
      className="pt-4 mt-4 divider-dotted flex flex-col items-center justify-center gap-2 min-h-[52px]"
      aria-live="polite"
    >
      {isLoadingMore ? (
        <div className="inline-flex items-center gap-2.5 text-xs font-bold text-accent">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>Carregando mais...</span>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span
              className="w-1.5 h-1.5 rounded-full loading-dot"
              style={{
                backgroundColor: 'var(--accent-primary)',
                animationDelay: '0ms',
              }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full loading-dot"
              style={{
                backgroundColor: 'var(--accent-primary)',
                animationDelay: '150ms',
              }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full loading-dot"
              style={{
                backgroundColor: 'var(--accent-primary)',
                animationDelay: '300ms',
              }}
            />
          </span>
        </div>
      ) : (
        <span className="font-mono-num text-[11px] text-secondary">
          Mostrando {Math.min(visibleCount, totalItems)} de {totalItems} · role para ver mais
        </span>
      )}
    </div>
  );
}
