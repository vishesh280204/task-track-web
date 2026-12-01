import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

export interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}

export function Pagination({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50],
  itemLabel = 'tasks',
}: PaginationProps) {
  const displayTotalPages = Math.max(1, totalPages);
  const effectivePage = Math.min(Math.max(1, page), displayTotalPages);
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = total === 0 ? 0 : Math.min(page * limit, total);
  const canGoPrev = page > 1;
  const canGoNext = totalPages > 0 && page < totalPages;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="text-muted-foreground">
        {total === 0 ? (
          <span>Showing 0 {itemLabel}</span>
        ) : (
          <span>
            Showing <span className="font-semibold text-slate-900">{start}</span>–
            <span className="font-semibold text-slate-900">{end}</span> of{' '}
            <span className="font-semibold text-slate-900">{total}</span>{' '}
            {total === 1 ? itemLabel.replace(/s$/, '') : itemLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {onLimitChange ? (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Per page</span>
            <Select
              aria-label="Rows per page"
              value={String(limit)}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-8 w-20 text-xs"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

        <span className="text-xs font-medium text-slate-700">
          Page {effectivePage} of {displayTotalPages}
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Previous page"
            disabled={!canGoPrev}
            onClick={() => onPageChange(page - 1)}
            className="gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Next page"
            disabled={!canGoNext}
            onClick={() => onPageChange(page + 1)}
            className="gap-1"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
