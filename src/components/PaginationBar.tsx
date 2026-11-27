import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  pageSizeOptions?: number[];
  onPageChange: (next: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
}

function getVisiblePages(current: number, total: number): (number | 'ellipsis-left' | 'ellipsis-right')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('ellipsis-left');
  for (let i = left; i <= right; i += 1) {
    pages.push(i);
  }
  if (right < total - 1) pages.push('ellipsis-right');
  pages.push(total);
  return pages;
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = 'registros',
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  if (totalItems === 0) return null;

  const safePages = Math.max(1, totalPages);
  const safePage = Math.min(safePages, Math.max(1, page));
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  const visiblePages = getVisiblePages(safePage, safePages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#1C1C1E] px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-normal text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
          Mostrando <strong className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{start}–{end}</strong> de{' '}
          <strong className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{totalItems}</strong> {itemLabel}
        </span>

        {pageSizeOptions && onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6] font-medium">
            <span>Mostrar:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] px-2.5 py-1 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:outline-none"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {safePages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.03] dark:hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Anterior
          </button>

          <div className="hidden sm:flex items-center gap-1">
            {visiblePages.map((p) =>
              typeof p === 'string' ? (
                <span key={p} className="px-1.5 font-medium text-[#86868B]">
                  ...
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  className={`min-w-[2rem] h-8 rounded-full px-2 text-xs font-semibold tabular-nums transition ${
                    p === safePage
                      ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <span className="sm:hidden px-2 font-medium text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
            {safePage} / {safePages}
          </span>

          <button
            type="button"
            disabled={safePage >= safePages}
            onClick={() => onPageChange(safePage + 1)}
            className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.03] dark:hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40 transition"
          >
            Siguiente
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
