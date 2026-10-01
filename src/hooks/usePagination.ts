import { useState, useMemo, useEffect } from 'react';

export interface UsePaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
  mode?: 'pages' | 'lazy'; // 'pages' = standard pagination, 'lazy' = load more / append
}

export interface UsePaginationResult<T> {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  totalItems: number;
  totalPages: number;
  paginatedItems: T[];
  startIndex: number;
  endIndex: number;
  nextPage: () => void;
  prevPage: () => void;
  canNext: boolean;
  canPrev: boolean;
  loadMore: (step?: number) => void;
  hasMore: boolean;
  visibleCount: number;
  resetPagination: () => void;
}

export function usePagination<T>(
  items: T[],
  options: UsePaginationOptions = {}
): UsePaginationResult<T> {
  const { initialPage = 1, initialPageSize = 10, mode = 'pages' } = options;

  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [pageSize, setPageSize] = useState<number>(initialPageSize);
  const [lazyCount, setLazyCount] = useState<number>(initialPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Reset page if it exceeds totalPages due to filters/search
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  // Reset lazy count when items array reference or length drastically changes
  useEffect(() => {
    if (lazyCount < pageSize) {
      setLazyCount(pageSize);
    }
  }, [pageSize]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const paginatedItems = useMemo(() => {
    if (mode === 'lazy') {
      return items.slice(0, lazyCount);
    }
    return items.slice(startIndex, endIndex);
  }, [items, mode, lazyCount, startIndex, endIndex]);

  const canNext = currentPage < totalPages;
  const canPrev = currentPage > 1;
  const hasMore = lazyCount < totalItems;

  const nextPage = () => {
    if (canNext) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const prevPage = () => {
    if (canPrev) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const loadMore = (step?: number) => {
    const inc = step || pageSize;
    setLazyCount(prev => Math.min(prev + inc, totalItems));
  };

  const resetPagination = () => {
    setCurrentPage(1);
    setLazyCount(pageSize);
  };

  return {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    startIndex,
    endIndex,
    nextPage,
    prevPage,
    canNext,
    canPrev,
    loadMore,
    hasMore,
    visibleCount: mode === 'lazy' ? Math.min(lazyCount, totalItems) : paginatedItems.length,
    resetPagination
  };
}
