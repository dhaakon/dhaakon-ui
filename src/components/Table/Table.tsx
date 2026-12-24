import { forwardRef, useId, type ReactElement, type ReactNode, type Ref, type TableHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { TableScroll } from './TableScroll';

export interface Column<Row> {
  /**
   * Stable, unique key. When it names a field of the row it is also the
   * default cell accessor; any other string (`'actions'`) needs a `cell`.
   */
  key: (keyof Row & string) | (string & {});
  header: ReactNode;
  /** Custom cell renderer. */
  cell?: (row: Row, index: number) => ReactNode;
  /** Right-align + monospace — for counts, sizes, dates. */
  numeric?: boolean;
  /** Render this column's cells as `<th scope="row">`: the cell that names its row. */
  rowHeader?: boolean;
  width?: string | number;
}

export interface TableProps<Row> extends Omit<TableHTMLAttributes<HTMLTableElement>, 'children'> {
  columns: readonly Column<Row>[];
  data: readonly Row[];
  /** Row key accessor. Defaults to the array index. */
  rowKey?: (row: Row, index: number) => string | number;
  caption?: ReactNode;
  hoverable?: boolean;
  dense?: boolean;
  /** Shown in place of the body when `data` is empty. Default "No rows". */
  emptyText?: ReactNode;
}

function TableInner<Row>(
  { columns, data, rowKey, caption, hoverable = true, dense, emptyText = 'No rows', className, ...rest }: TableProps<Row>,
  ref: Ref<HTMLTableElement>,
) {
  const captionId = useId();
  const { 'aria-label': label, 'aria-labelledby': labelledBy } = rest;
  return (
    // Named like the table: by its own label, else by the caption.
    <TableScroll label={labelledBy == null ? label : undefined} labelledBy={labelledBy ?? (label == null && caption != null ? captionId : undefined)}>
      <table
        ref={ref}
        className={cn('dhk-table', hoverable && 'dhk-table--hoverable', dense && 'dhk-table--dense', className)}
        {...rest}
      >
        {caption != null && <caption id={captionId}>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn(c.numeric && 'dhk-table__num')} style={{ width: c.width }}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ color: 'var(--dhk-text-subtle)' }}>
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={rowKey ? rowKey(row, i) : i}>
                {columns.map((c) => {
                  const content = c.cell ? c.cell(row, i) : String((row as Record<string, unknown>)[c.key] ?? '');
                  return c.rowHeader ? (
                    <th key={c.key} scope="row" className={cn('dhk-table__rowheader', c.numeric && 'dhk-table__num')}>
                      {content}
                    </th>
                  ) : (
                    <td key={c.key} className={cn(c.numeric && 'dhk-table__num')}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </TableScroll>
  );
}

/**
 * Read-only tabular display from `columns` and `data`. The ref and every
 * table attribute go to the `<table>`; it sits in a wrapper that scrolls
 * sideways when the table is wider than its container. While it does, the
 * wrapper is a tab stop with the table's name, for scrolling with the arrow
 * keys: give the table a `caption` or an `aria-label`.
 */
// forwardRef erases the row type; the cast puts the generic back.
export const Table = forwardRef(TableInner) as <Row>(
  props: TableProps<Row> & { ref?: Ref<HTMLTableElement> },
) => ReactElement;
