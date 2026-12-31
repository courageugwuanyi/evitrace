import { ChevronLeft, ChevronRight } from "lucide-react";

export type ListPagerProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
};

export function ListPager({
  page,
  totalPages,
  totalItems,
  pageSize,
  startIndex,
  endIndex,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  className = "",
}: ListPagerProps) {
  const smallestPageSize =
    pageSizeOptions && pageSizeOptions.length > 0
      ? Math.min(pageSize, ...pageSizeOptions)
      : pageSize;

  if (totalItems <= smallestPageSize && totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs ${className}`.trim()}
      style={{ borderColor: "var(--ev-border)", color: "var(--ev-subtle)" }}
    >
      <div className="tabular-nums">
        {startIndex}-{endIndex} of {totalItems}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pageSizeOptions && pageSizeOptions.length > 1 && onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              value={String(pageSize)}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="h-8 rounded-md border bg-card px-2 text-xs font-medium outline-none"
              style={{ borderColor: "var(--ev-border)", color: "var(--ev-navy)" }}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={String(option)}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex h-8 items-center gap-1 rounded-md border bg-card px-2.5 text-xs font-medium transition-colors hover:bg-[var(--ev-bg)] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ borderColor: "var(--ev-border)", color: "var(--ev-navy)" }}
          >
            <ChevronLeft size={14} />
            Previous
          </button>
          <span className="px-1.5 tabular-nums font-medium" style={{ color: "var(--ev-navy)" }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="inline-flex h-8 items-center gap-1 rounded-md border bg-card px-2.5 text-xs font-medium transition-colors hover:bg-[var(--ev-bg)] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ borderColor: "var(--ev-border)", color: "var(--ev-navy)" }}
          >
            Next
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </nav>
  );
}
