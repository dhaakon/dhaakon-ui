import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type FeaturedIconTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';

export interface FeaturedIconProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  tone?: FeaturedIconTone;
  /** Filled rather than outlined. */
  solid?: boolean;
  /** Circular rather than square. */
  circle?: boolean;
}

/**
 * An icon in a bordered frame — the lead-in for empty states, alerts and
 * feature rows. Decorative (`aria-hidden`) by default; give it `role="img"`
 * and an `aria-label` if it carries meaning on its own, and it is exposed.
 */
export const FeaturedIcon = forwardRef<HTMLSpanElement, FeaturedIconProps>(function FeaturedIcon(
  { children, size = 'md', tone = 'neutral', solid, circle, className, ...rest },
  ref,
) {
  const named = rest.role != null || rest['aria-label'] != null || rest['aria-labelledby'] != null;
  return (
    <span
      ref={ref}
      aria-hidden={named ? undefined : true}
      className={cn(
        'dhk-featured-icon',
        `dhk-featured-icon--${size}`,
        tone !== 'neutral' && `dhk-featured-icon--${tone}`,
        solid && 'dhk-featured-icon--solid',
        circle && 'dhk-featured-icon--circle',
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
});
