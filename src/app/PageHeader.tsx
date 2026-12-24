import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  /** Sits beside the title — a status badge, a version chip. */
  badge?: ReactNode;
  description?: ReactNode;
  /** A `<Breadcrumbs>` above the title. */
  breadcrumbs?: ReactNode;
  /** Primary and secondary buttons, right-aligned. */
  actions?: ReactNode;
  /** A `<Tabs>` list below — the header and tabs read as one block. */
  tabs?: ReactNode;
  /** Drop the bottom rule, for when the content below draws its own. */
  flush?: boolean;
  /** Level of the title heading. Default 1; lower it when the page already has an `h1`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * The top of a screen: breadcrumbs, title, description, actions, and
 * optionally the page's tab strip.
 *
 * Keep `actions` to one primary and one or two secondary. A header with five
 * buttons is a menu wearing a disguise.
 */
export const PageHeader = forwardRef<HTMLElement, PageHeaderProps>(function PageHeader({
  title,
  badge,
  description,
  breadcrumbs,
  actions,
  tabs,
  flush,
  headingLevel = 1,
  className,
  children,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h1';
  return (
    <header ref={ref} className={cn('dhk-pageheader', flush && 'dhk-pageheader--flush', className)} {...rest}>
      {breadcrumbs}
      <div className="dhk-pageheader__row">
        <div className="dhk-pageheader__text">
          {/* The badge sits beside the heading, not in it: a status chip is not part of the page's name. */}
          <div className="dhk-pageheader__titlerow">
            <Heading className="dhk-pageheader__title">{title}</Heading>
            {badge}
          </div>
          {description != null && <p className="dhk-pageheader__desc">{description}</p>}
        </div>
        {actions != null && <div className="dhk-pageheader__actions">{actions}</div>}
      </div>
      {children}
      {tabs}
    </header>
  );
});

export interface SectionHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Heading level — match the surrounding document outline. Default 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** A smaller ruled heading for a block within a page. */
export const SectionHeader = forwardRef<HTMLDivElement, SectionHeaderProps>(function SectionHeader({
  title,
  description,
  actions,
  headingLevel = 2,
  className,
  ...rest
}, ref) {
  const H = `h${headingLevel}` as 'h2';
  return (
    <div ref={ref} className={cn('dhk-sectionheader', className)} {...rest}>
      <div>
        <H className="dhk-sectionheader__title">{title}</H>
        {description != null && <p className="dhk-sectionheader__desc">{description}</p>}
      </div>
      {actions}
    </div>
  );
});
