import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface FieldNoteProps extends HTMLAttributes<HTMLElement> {
  /** Bracketed label — "Field note 02.1", "Why this is pertinent". */
  label: ReactNode;
  children: ReactNode;
}

/**
 * A `[bracketed]` serif aside — dhaakon.com's margin annotations.
 *
 * Exposed as a `note` named by its label. A bare `<aside>` is a complementary
 * landmark, and a page with a dozen annotations would have a dozen of them,
 * all unnamed.
 */
export const FieldNote = forwardRef<HTMLElement, FieldNoteProps>(function FieldNote({ label, children, className, ...rest }, ref) {
  const labelId = useId();
  return (
    <aside ref={ref} role="note" aria-labelledby={labelId} className={cn('dhk-fieldnote', className)} {...rest}>
      <span className="dhk-fieldnote__label" id={labelId}>{label}</span>
      <div className="dhk-fieldnote__body">{children}</div>
    </aside>
  );
});
