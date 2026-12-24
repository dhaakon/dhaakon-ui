import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface ErrorPageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Status or short code — "404", "Error 500". */
  code?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** A `<FeaturedIcon>` above the code. */
  icon?: ReactNode;
  actions?: ReactNode;
  /** Technical detail worth copying into a bug report. */
  detail?: ReactNode;
  /** Level of the title heading. Default 1. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * A full-page failure state.
 *
 * Say what happened in words, not just a number, and give at least one way
 * out. `detail` is for the request id or stack line worth pasting into an
 * issue — useful to the one reader in twenty who will.
 */
export const ErrorPage = forwardRef<HTMLDivElement, ErrorPageProps>(function ErrorPage({
  code,
  title,
  description,
  icon,
  actions,
  detail,
  headingLevel = 1,
  className,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h1';
  return (
    <div ref={ref} className={cn('dhk-errorpage', className)} {...rest}>
      <div className="dhk-errorpage__inner">
        {icon}
        {code != null && <span className="dhk-errorpage__code">{code}</span>}
        <Heading className="dhk-errorpage__title">{title}</Heading>
        {description != null && <p className="dhk-errorpage__desc">{description}</p>}
        {actions != null && <div className="dhk-errorpage__actions">{actions}</div>}
        {detail != null && <pre className="dhk-mono dhk-errorpage__detail" tabIndex={0}>{detail}</pre>}
      </div>
    </div>
  );
});
