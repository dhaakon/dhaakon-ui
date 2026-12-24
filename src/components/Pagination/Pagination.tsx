'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { ChevronLeftIcon, ChevronRightIcon } from '../../lib/icons';

export interface PaginationLabels {
  /** Default "Previous page". */
  previous?: string;
  /** Default "Next page". */
  next?: string;
  /** Accessible name of a page button. Default `(n) => `Page ${n}``. */
  page?: (page: number) => string;
}

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  /** 1-based. A value outside `1…pageCount` is shown as the nearest real page. */
  page: number;
  /**
   * Total pages. `0` is treated as one empty page. Pass `Infinity` when the
   * source cannot say (cursor paging): Next stays enabled and no total is shown.
   */
  pageCount: number;
  /** Called with the new page; not called for the page already shown. */
  onPageChange: (page: number) => void;
  /** Page buttons either side of the current one before eliding. */
  siblings?: number;
  /** Left-hand summary, e.g. "41–60 of 312". Default "Page 3 of 12". */
  summary?: ReactNode;
  /** Prev/next only — for cursor-based sources with no known page count. */
  compact?: boolean;
  /** Wording of the buttons, for translation. Name the landmark with `aria-label`. */
  labels?: PaginationLabels;
}

/**
 * Page navigation. Builds an elided window (1 … 4 5 6 … 20) rather than
 * rendering every page; the window keeps one length on every page, so the
 * buttons stay put while someone clicks through.
 *
 * Previous and Next are `aria-disabled` at the ends, not `disabled`: whoever
 * pages to the end from the keyboard is standing on the button by then, and a
 * browser drops focus from a button that becomes disabled.
 */
export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  { page, pageCount, onPageChange, siblings = 1, summary, compact, labels, className, ...rest },
  ref,
) {
  const known = Number.isFinite(pageCount);
  const count = known ? Math.max(1, Math.floor(pageCount)) : Infinity;
  const current = Math.min(count, Math.max(1, Math.floor(page) || 1));
  const go = (n: number) => {
    const next = Math.min(count, Math.max(1, n));
    if (next !== current) onPageChange(next);
  };
  const pageLabel = labels?.page ?? ((n: number) => `Page ${n}`);
  // Without a total there is no strip to build: show where we are, nothing else.
  const pages = compact ? [] : known ? pageWindow(current, count, Math.max(0, siblings)) : [current];

  return (
    <nav ref={ref} aria-label="Pagination" className={cn('dhk-pagination', className)} {...rest}>
      <span className="dhk-pagination__summary">
        {summary ?? (known ? `Page ${current} of ${count}` : `Page ${current}`)}
      </span>
      <div className="dhk-pagination__pages">
        <button
          type="button"
          className="dhk-pagination__page"
          onClick={() => go(current - 1)}
          aria-disabled={current <= 1 || undefined}
          aria-label={labels?.previous ?? 'Previous page'}
        >
          <ChevronLeftIcon />
        </button>

        {pages.map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="dhk-pagination__ellipsis" aria-hidden>
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className="dhk-pagination__page"
              aria-current={p === current ? 'page' : undefined}
              aria-label={pageLabel(p)}
              onClick={() => go(p)}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          className="dhk-pagination__page"
          onClick={() => go(current + 1)}
          aria-disabled={current >= count || undefined}
          aria-label={labels?.next ?? 'Next page'}
        >
          <ChevronRightIcon />
        </button>
      </div>
    </nav>
  );
});

function range(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
}

/**
 * First, last, and `siblings` either side of current — always the same number
 * of slots, and a gap only where it stands for two or more pages.
 */
function pageWindow(page: number, count: number, siblings: number): (number | 'gap')[] {
  // first + last + current + siblings + 2 gaps
  const slots = siblings * 2 + 5;
  if (count <= slots) return range(1, count);

  // Near an end, the gap on that side would hide one page at most: show the pages instead.
  if (page <= siblings + 3) return [...range(1, slots - 2), 'gap', count];
  if (page >= count - siblings - 2) return [1, 'gap', ...range(count - slots + 3, count)];
  return [1, 'gap', ...range(page - siblings, page + siblings), 'gap', count];
}
