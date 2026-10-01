import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Layers } from 'lucide-react';

export interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (newSize: number) => void;
  pageSizeOptions?: number[];
  scrollToId?: string;
  itemName?: string;
  className?: string;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [6, 12, 24, 48],
  scrollToId,
  itemName = 'registos',
  className = ''
}) => {
  if (totalItems <= 0) return null;

  const handlePageSelect = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    onPageChange(page);
    if (scrollToId) {
      const el = document.getElementById(scrollToId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      if (start > 2) {
        pages.push('ellipsis');
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages - 1) {
        pages.push('ellipsis');
      }

      pages.push(totalPages);
    }

    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div className={`bg-white border border-slate-200 rounded-xl p-3 sm:px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-2xs ${className}`}>
      {/* Informações de Contagem */}
      <div className="flex items-center gap-2 text-slate-500 font-medium">
        <Layers className="w-3.5 h-3.5 text-[#1054A3]" />
        <span>
          A mostrar <strong className="text-slate-800 font-bold">{totalItems === 0 ? 0 : startIndex + 1}</strong> a{' '}
          <strong className="text-slate-800 font-bold">{endIndex}</strong> de{' '}
          <strong className="text-slate-900 font-black">{totalItems}</strong> {itemName}
        </span>
      </div>

      {/* Controlo de Páginas e Seletor de Tamanho */}
      <div className="flex flex-wrap items-center gap-2">
        {onPageSizeChange && pageSizeOptions.length > 1 && (
          <div className="flex items-center gap-1.5 mr-2 pr-2 border-r border-slate-200">
            <span className="text-[11px] text-slate-500 font-medium hidden md:inline">Por página:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold rounded-lg px-2 py-1 outline-none focus:border-[#1054A3] cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            {/* Primeira Página */}
            <button
              type="button"
              onClick={() => handlePageSelect(1)}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Primeira Página"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>

            {/* Página Anterior */}
            <button
              type="button"
              onClick={() => handlePageSelect(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Página Anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {/* Números das Páginas */}
            <div className="flex items-center gap-1">
              {pages.map((p, idx) => {
                if (p === 'ellipsis') {
                  return (
                    <span key={`ell-${idx}`} className="px-1 text-slate-400 font-bold select-none">
                      ...
                    </span>
                  );
                }

                const isActive = p === currentPage;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePageSelect(p)}
                    className={`min-w-[28px] h-7 px-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#1054A3] text-white shadow-2xs font-black'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            {/* Página Seguinte */}
            <button
              type="button"
              onClick={() => handlePageSelect(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Página Seguinte"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            {/* Última Página */}
            <button
              type="button"
              onClick={() => handlePageSelect(totalPages)}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Última Página"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
