'use client';

import { createContext, forwardRef, useContext } from 'react';
import {
  Toolbar as AriaToolbar,
  Separator,
  type SeparatorProps as AriaSeparatorProps,
  type ToolbarProps as AriaToolbarProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';

type Orientation = 'horizontal' | 'vertical';
const ToolbarOrientation = createContext<Orientation>('horizontal');

export interface ToolbarProps extends Omit<AriaToolbarProps, 'className'> {
  className?: string;
}

/**
 * A row of controls that behaves as one tab stop.
 *
 * Tab moves past the whole toolbar; arrow keys move between the controls
 * inside it. That keeps a dense action bar from swallowing a dozen tab
 * presses, and is what WAI-ARIA expects of one. Give it an `aria-label`.
 */
export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  { className, ...rest },
  ref,
) {
  return (
    <ToolbarOrientation.Provider value={rest.orientation ?? 'horizontal'}>
      <AriaToolbar {...rest} ref={ref} className={cn('dhk-toolbar', className)} />
    </ToolbarOrientation.Provider>
  );
});

export interface ToolbarSeparatorProps extends Omit<AriaSeparatorProps, 'className' | 'orientation'> {
  /** Defaults to the cross axis of the enclosing toolbar: vertical in a row, horizontal in a column. */
  orientation?: Orientation;
  className?: string;
}

/** A visual divider between groups of toolbar controls. */
export function ToolbarSeparator({ orientation, className, ...rest }: ToolbarSeparatorProps) {
  const toolbar = useContext(ToolbarOrientation);
  return (
    <Separator
      {...rest}
      orientation={orientation ?? (toolbar === 'vertical' ? 'horizontal' : 'vertical')}
      className={cn('dhk-toolbar__separator', className)}
    />
  );
}
