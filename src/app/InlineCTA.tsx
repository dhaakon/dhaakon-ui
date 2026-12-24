import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface InlineCTAProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  /** A `<FeaturedIcon>` or similar, before the copy. */
  icon?: ReactNode;
  actions?: ReactNode;
  variant?: 'default' | 'accent' | 'ink';
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * A banner promoting the next step — an upgrade, a new feature, an
 * unfinished setup task.
 *
 * Not an `Alert`: an alert reports the state of what is on screen, this asks
 * for something unrelated to it. Keep at most one per page, or they stop
 * being read at all.
 */
export const InlineCTA = forwardRef<HTMLDivElement, InlineCTAProps>(function InlineCTA({
  title,
  description,
  icon,
  actions,
  variant = 'default',
  headingLevel = 3,
  className,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h3';
  return (
    <div
      ref={ref}
      // `dhk-dark` makes the ink block a nested dark theme scope for whatever is placed in it.
      className={cn('dhk-inlinecta', variant !== 'default' && `dhk-inlinecta--${variant}`, variant === 'ink' && 'dhk-dark', className)}
      {...rest}
    >
      {icon}
      <div className="dhk-inlinecta__text">
        <Heading className="dhk-inlinecta__title">{title}</Heading>
        {description != null && <p className="dhk-inlinecta__desc">{description}</p>}
      </div>
      {actions != null && <div className="dhk-inlinecta__actions">{actions}</div>}
    </div>
  );
});
