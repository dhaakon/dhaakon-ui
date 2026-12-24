import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface DataViewProps extends HTMLAttributes<HTMLDivElement> {
  /** A `<FilterBar>`, or any search/filter row. */
  toolbar?: ReactNode;
  /** The data itself — a `<DataTable>`, a `<GridList>`, a set of cards. */
  children: ReactNode;
  /** A `<PaginationBar>`. Left out while the view is empty. */
  pagination?: ReactNode;
  /**
   * Shown instead of the children when there are no rows — an `<EmptyState>`.
   * The toolbar stays visible so a filter can be cleared.
   */
  empty?: ReactNode;
  isEmpty?: boolean;
  /** Dim the body and mark it busy while refetching. */
  isLoading?: boolean;
}

/**
 * Filter bar, data and pagination as one block.
 *
 * A frame, not a grid: it lays out the three parts and swaps the body for an
 * empty state. Sorting, selection and keyboard navigation belong to what you
 * put inside it (`DataTable`).
 *
 * When empty it keeps the toolbar on screen and swaps only the body — hiding
 * the filters along with the rows leaves no way to undo the filter that
 * emptied it.
 *
 * ```tsx
 * <DataView toolbar={<FilterBar … />} pagination={<PaginationBar … />}>
 *   <DataTable …>…</DataTable>
 * </DataView>
 * ```
 */
export const DataView = forwardRef<HTMLDivElement, DataViewProps>(function DataView({
  toolbar,
  children,
  pagination,
  empty,
  isEmpty,
  isLoading,
  className,
  ...rest
}, ref) {
  return (
    <div ref={ref} {...rest} className={cn('dhk-dataview', className)}>
      {toolbar}
      <div className="dhk-dataview__body" aria-busy={isLoading || undefined}>
        {isEmpty && empty != null ? empty : children}
      </div>
      {!isEmpty && pagination}
    </div>
  );
});
