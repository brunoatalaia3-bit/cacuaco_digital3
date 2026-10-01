import React from 'react';
import { ArrowDown, Check, Loader2 } from 'lucide-react';

export interface LazyLoadMoreButtonProps {
  currentCount: number;
  totalCount: number;
  onLoadMore: () => void;
  step?: number;
  isLoading?: boolean;
  itemName?: string;
  className?: string;
}

export const LazyLoadMoreButton: React.FC<LazyLoadMoreButtonProps> = ({
  currentCount,
  totalCount,
  onLoadMore,
  step = 8,
  isLoading = false,
  itemName = 'registos',
  className = ''
}) => {
  if (totalCount <= 0 || currentCount >= totalCount) return null;

  const remaining = totalCount - currentCount;
  const nextBatch = Math.min(remaining, step);

  return (
    <div className={`text-center py-4 space-y-2 ${className}`}>
      <button
        type="button"
        onClick={onLoadMore}
        disabled={isLoading}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 active:bg-slate-100 text-[#1054A3] border border-blue-200 hover:border-[#1054A3] text-xs font-bold rounded-xl shadow-2xs transition-all cursor-pointer group"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-[#1054A3]" />
            <span>A carregar mais {itemName}...</span>
          </>
        ) : (
          <>
            <ArrowDown className="w-3.5 h-3.5 text-[#1054A3] group-hover:translate-y-0.5 transition-transform" />
            <span>Carregar mais +{nextBatch} {itemName}</span>
          </>
        )}
      </button>
      <p className="text-[11px] text-slate-500 font-medium">
        A exibir <strong className="text-slate-700">{currentCount}</strong> de <strong className="text-slate-900">{totalCount}</strong> {itemName}
      </p>
    </div>
  );
};
