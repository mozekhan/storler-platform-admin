'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  page: number;
  pages?: number;
  totalPages?: number;
  total?: number;
  limit?: number;
  onPage?: (page: number) => void;
  onPageChange?: (page: number) => void;
  className?: string;
}

function getPageNumbers(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const nums: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) nums.push('ellipsis');
  for (let p = start; p <= end; p++) nums.push(p);
  if (end < totalPages - 1) nums.push('ellipsis');
  nums.push(totalPages);
  return nums;
}

export function Pagination({
  page,
  pages,
  totalPages,
  total,
  limit,
  onPage,
  onPageChange,
  className = '',
}: PaginationProps) {
  const safeTotalPages = Math.max(1, Number(totalPages ?? pages ?? 1));
  const safePage = Math.min(Math.max(1, Number(page || 1)), safeTotalPages);
  const handleChange = onPageChange || onPage || (() => {});

  if (safeTotalPages <= 1 && (total === undefined || total === 0)) {
    return null;
  }

  const pageNumbers = getPageNumbers(safePage, safeTotalPages);
  const startItem = total && limit ? (safePage - 1) * limit + 1 : null;
  const endItem = total && limit ? Math.min(safePage * limit, total) : null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-white ${className}`}
    >
      <div className="text-xs text-slate-500">
        {startItem && endItem && total ? (
          <>
            Showing <span className="font-semibold text-slate-800">{startItem}</span>–
            <span className="font-semibold text-slate-800">{endItem}</span> of{' '}
            <span className="font-semibold text-slate-800">{total}</span>
          </>
        ) : (
          <>
            Page <span className="font-semibold text-slate-800">{safePage}</span> of{' '}
            <span className="font-semibold text-slate-800">{safeTotalPages}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => handleChange(safePage - 1)}
          disabled={safePage <= 1}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
        >
          <ChevronLeft size={14} /> Prev
        </button>

        {pageNumbers.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`el-${idx}`} className="px-2 text-xs text-slate-400 select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => handleChange(item)}
              className={`min-w-[32px] h-8 px-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                item === safePage
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => handleChange(safePage + 1)}
          disabled={safePage >= safeTotalPages}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
