'use client';

import { forwardRef, useMemo, type HTMLAttributes, type ReactNode } from 'react';
import { useLocale } from 'react-aria-components';
import { cn } from '../lib/cn';
import { Pagination, type PaginationLabels } from '../components/Pagination/Pagination';
import { Select, SelectItem } from '../components/Select/Select';

export interface PaginationBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 1-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  /** Sizes offered. The current `pageSize` is always offered too. */
  pageSizeOptions?: readonly number[];
  /** Called with the new size, followed by `onPageChange(1)` when another page was showing. */
  onPageSizeChange?: (size: number) => void;
  /** Total rows, used to build the "41–60 of 312" summary. */
  totalItems?: number;
  itemNoun?: string;
  /**
   * Replaces the built-in English summary. `from` and `to` are 0 when there are
   * no items; numbers arrive unformatted.
   */
  renderSummary?: (range: { from: number; to: number; total: number }) => ReactNode;
  /** Visible label of the page-size control. Default "Rows". */
  pageSizeLabel?: ReactNode;
  /** Accessible name of the page-size control. Default "Rows per page". */
  pageSizeAriaLabel?: string;
  /** Wording of the previous, next and page buttons, for translation. */
  labels?: PaginationLabels;
  /** Accessible name of the page navigation landmark. Default "Pagination". */
  navigationLabel?: string;
  /** Page buttons either side of the current one before eliding. Default 1. */
  siblings?: number;
}

/**
 * Page size, result range and page navigation on one ruled row.
 *
 * Changing the page size resets to page 1 — staying on page 9 after
 * quadrupling the rows per page lands the reader somewhere they did not ask
 * to be.
 */
export const PaginationBar = forwardRef<HTMLDivElement, PaginationBarProps>(function PaginationBar({
  page,
  pageCount,
  onPageChange,
  pageSize,
  pageSizeOptions = [10, 20, 50, 100],
  onPageSizeChange,
  totalItems,
  itemNoun = 'items',
  renderSummary,
  pageSizeLabel = 'Rows',
  pageSizeAriaLabel = 'Rows per page',
  labels,
  navigationLabel,
  siblings,
  className,
  ...rest
}, ref) {
  const { locale } = useLocale();
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  let summary: ReactNode;
  if (totalItems != null && pageSize != null && pageSize > 0) {
    const total = Math.max(0, totalItems);
    // A page past the end (the list shrank under the reader) reports the last real range.
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, page), lastPage);
    const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
    const to = Math.min(current * pageSize, total);
    summary = renderSummary
      ? renderSummary({ from, to, total })
      : total === 0
        ? `0 ${itemNoun}`
        : `${format.format(from)}–${format.format(to)} of ${format.format(total)} ${itemNoun}`;
  }
  const sizes = pageSize == null || pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pageSize].sort((a, b) => a - b);

  return (
    <div ref={ref} className={cn('dhk-paginationbar', className)} {...rest}>
      {pageSize != null && onPageSizeChange && (
        <div className="dhk-paginationbar__size">
          <span aria-hidden>{pageSizeLabel}</span>
          <Select
            aria-label={pageSizeAriaLabel}
            value={String(pageSize)}
            onChange={(k) => {
              if (k == null) return;
              onPageSizeChange(Number(k));
              if (page !== 1) onPageChange(1);
            }}
          >
            {sizes.map((n) => (
              <SelectItem key={n} id={String(n)}>{String(n)}</SelectItem>
            ))}
          </Select>
        </div>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        onPageChange={onPageChange}
        summary={summary}
        labels={labels}
        siblings={siblings}
        // An explicit `undefined` would erase the primitive's default name.
        {...(navigationLabel != null ? { 'aria-label': navigationLabel } : null)}
        style={{ flex: 1, paddingTop: 0, borderTop: 'none' }}
      />
    </div>
  );
});
