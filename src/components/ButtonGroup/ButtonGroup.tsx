import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  orientation?: 'horizontal' | 'vertical';
  /**
   * Accessible name for the group — what the joined buttons have in common
   * ("Time range", "Container actions"). Shorthand for `aria-label`; use
   * `aria-labelledby` instead when a visible heading already names it.
   */
  label?: string;
}

/**
 * Joins buttons into one unit, collapsing the hairline between neighbours.
 *
 * This is layout and grouping only: it renders `role="group"` and adds no
 * selection state or arrow-key navigation. Use `variant="outline"` on the
 * children — a row of solid buttons reads as several primary actions.
 */
export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { children, orientation = 'horizontal', label, className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      data-orientation={orientation}
      className={cn('dhk-btngroup', className)}
      {...rest}
    >
      {children}
    </div>
  );
});
