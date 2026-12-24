'use client';

import { forwardRef, type ReactNode } from 'react';
import {
  GridList as AriaGridList,
  GridListItem as AriaGridListItem,
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  type GridListProps as AriaGridListProps,
  type GridListItemProps as AriaGridListItemProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { Checkbox } from '../Checkbox/Checkbox';

export interface GridListProps<T extends object> extends Omit<AriaGridListProps<T>, 'className'> {
  /** Shown when there are no items. Wins over `renderEmptyState`. */
  emptyText?: ReactNode;
  className?: string;
}

/**
 * A selectable, keyboard-navigable list — rows that may hold their own
 * buttons and links.
 *
 * Between this and `Table`: reach for `GridList` when each row is a single
 * thing with actions, and `DataTable` when the row is a record with columns
 * worth comparing down the page.
 */
export function GridList<T extends object>({ emptyText, renderEmptyState, className, ...rest }: GridListProps<T>) {
  return (
    <AriaGridList
      {...rest}
      className={cn('dhk-gridlist', className)}
      renderEmptyState={
        emptyText != null ? () => <div className="dhk-gridlist__empty">{emptyText}</div> : renderEmptyState
      }
    />
  );
}

export interface GridListItemProps extends Omit<AriaGridListItemProps, 'className' | 'children'> {
  children?: ReactNode;
  className?: string;
}

/**
 * One row. Renders its own selection checkbox when the list allows selection —
 * React Aria's `slot="selection"` wires it to the list's state.
 *
 * A row whose children are plain text is its own `textValue`; give any other
 * row a `textValue` so type-to-select and screen readers have a string.
 */
export function GridListItem({ children, className, textValue, ...rest }: GridListItemProps) {
  return (
    <AriaGridListItem
      {...rest}
      // The wrapper always passes a render function, so React Aria can no
      // longer read a string child itself.
      textValue={textValue ?? (typeof children === 'string' ? children : undefined)}
      className={cn('dhk-gridlist__item', className)}
    >
      {({ selectionMode, selectionBehavior }) => (
        <>
          {selectionMode !== 'none' && selectionBehavior === 'toggle' && (
            <Checkbox slot="selection" />
          )}
          {children}
        </>
      )}
    </AriaGridListItem>
  );
}

export interface GridListActionProps extends Omit<AriaButtonProps, 'className' | 'style' | 'children'> {
  children: ReactNode;
  className?: string;
}

/**
 * A ghost button for a row's own action. Pressing it does not toggle the
 * row's selection. The first action in a row is pushed to the row's end.
 */
export const GridListAction = forwardRef<HTMLButtonElement, GridListActionProps>(function GridListAction(
  { children, className, ...rest },
  ref,
) {
  return (
    <AriaButton
      {...rest}
      ref={ref}
      className={cn('dhk-btn dhk-btn--ghost dhk-btn--sm dhk-gridlist__action', className)}
    >
      {children}
    </AriaButton>
  );
});
