'use client';

import { type ReactNode } from 'react';
import {
  DialogTrigger,
  Popover as AriaPopover,
  Dialog as AriaDialog,
  type PopoverProps as AriaPopoverProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';

// React Aria's PopoverProps has its own string `trigger`, so it is omitted here.
export interface PopoverProps extends Omit<AriaPopoverProps, 'children' | 'className' | 'trigger'> {
  /** The control that opens it — a kit or React Aria `Button`. */
  trigger: ReactNode;
  /** Receives a `close` function for buttons inside the panel. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Names the panel for screen readers. */
  'aria-label'?: string;
  /** Or name it by the id of a heading inside it. */
  'aria-labelledby'?: string;
  className?: string;
}

/**
 * A panel anchored to its trigger — filter panels, detail cards, small forms.
 * Uncontrolled by default; `isOpen` + `onOpenChange` control it, as on `Modal`
 * and `Drawer`.
 *
 * React Aria handles collision-aware placement, dismissal by Escape or a press
 * outside, and returning focus to the trigger. While it is open the page behind
 * is inert and does not scroll: the first press outside only closes it. It has
 * no backdrop to say so, and any press dismisses it, so use it for optional
 * detail rather than for work that must be completed.
 */
export function Popover({
  trigger,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  placement = 'bottom start',
  className,
  isOpen,
  defaultOpen,
  onOpenChange,
  ...rest
}: PopoverProps) {
  return (
    // The trigger owns the open state. Left on the popover it would be a
    // second, private state that the trigger button could never change.
    <DialogTrigger isOpen={isOpen} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger}
      <AriaPopover {...rest} placement={placement} className={cn('dhk-popover', className)}>
        <AriaDialog className="dhk-popover__dialog" aria-label={ariaLabel} aria-labelledby={ariaLabelledby}>
          {({ close }) => <>{typeof children === 'function' ? children(close) : children}</>}
        </AriaDialog>
      </AriaPopover>
    </DialogTrigger>
  );
}
