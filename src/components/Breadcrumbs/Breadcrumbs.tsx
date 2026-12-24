'use client';

import { type ReactNode } from 'react';
import {
  Breadcrumbs as AriaBreadcrumbs,
  Breadcrumb as AriaBreadcrumb,
  Link as AriaLink,
  type BreadcrumbsProps as AriaBreadcrumbsProps,
  type BreadcrumbProps as AriaBreadcrumbProps,
} from 'react-aria-components';
import { useBreadcrumbs } from 'react-aria/useBreadcrumbs';
import { cn } from '../../lib/cn';

export interface BreadcrumbsProps<T extends object> extends Omit<AriaBreadcrumbsProps<T>, 'className'> {
  /** Class for the list. The surrounding `<nav>` is unstyled. */
  className?: string;
}

/**
 * Trail of ancestor pages: a `<nav>` landmark (labelled "Breadcrumbs" in the
 * user's locale unless `aria-label` says otherwise) around an ordered list.
 * The final crumb is marked `aria-current="page"`.
 */
export function Breadcrumbs<T extends object>({
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...rest
}: BreadcrumbsProps<T>) {
  // React Aria Components puts the label on the list and renders no landmark;
  // the landmark is what lets people jump to the trail, so it carries the name.
  const { navProps } = useBreadcrumbs({ 'aria-label': ariaLabel });
  return (
    <nav {...navProps} aria-label={ariaLabelledby ? ariaLabel : navProps['aria-label']} aria-labelledby={ariaLabelledby}>
      <AriaBreadcrumbs
        {...rest}
        className={cn('dhk-breadcrumbs', className)}
        render={(props) => <ol {...props} aria-label={undefined} />}
      />
    </nav>
  );
}

export interface BreadcrumbProps extends Omit<AriaBreadcrumbProps, 'className' | 'children'> {
  children?: ReactNode;
  /**
   * Where the crumb goes. Leave it off the final crumb (the current page is
   * not a link), or off every crumb when `Breadcrumbs` handles `onAction`.
   */
  href?: string;
  /** Separator glyph drawn between this crumb and the next. */
  separator?: string;
  className?: string;
}

export function Breadcrumb({
  children,
  href,
  separator = '/',
  className,
  ...rest
}: BreadcrumbProps) {
  return (
    <AriaBreadcrumb {...rest} className={cn('dhk-breadcrumb', className)}>
      {({ isCurrent }) => (
        <>
          {/* Always a React Aria Link: it is what receives `aria-current`, and
              without an href it is still focusable for `onAction`. */}
          <AriaLink href={href} className="dhk-breadcrumb__link">{children}</AriaLink>
          {!isCurrent && (
            <span className="dhk-breadcrumb__sep" aria-hidden>
              {separator}
            </span>
          )}
        </>
      )}
    </AriaBreadcrumb>
  );
}
