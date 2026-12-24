'use client';

import { forwardRef, useId, useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface AppShellProps extends HTMLAttributes<HTMLDivElement> {
  /** Usually a `<HeaderNav>`. Rendered above the shell, sticky. */
  header?: ReactNode;
  /** Usually a `<SidebarNav>`. Omit for a full-width page. */
  sidebar?: ReactNode;
  /** Sidebar width. Default `15rem`. */
  sidebarWidth?: string;
  /** Use a section or div when embedding a shell within another page's main. */
  contentAs?: 'main' | 'section' | 'div';
  /** Accessible name of the content element. Ignored for `contentAs="div"`, which has no role to name. */
  contentLabel?: string;
  /** Id of the content element, the skip link's target. Generated when omitted. */
  contentId?: string;
  /**
   * Text of the "skip to content" link, the first tab stop of the page. It is
   * rendered when the shell owns the page's `main` and has a header or sidebar
   * to skip; pass a string to force it for other `contentAs` values, or `null`
   * to leave it out because the page already has one.
   */
  skipLinkLabel?: string | null;
  children: ReactNode;
}

/**
 * The frame every application screen sits in: sticky header, optional sticky
 * sidebar, scrolling main column.
 *
 * The sidebar collapses above the main column under 860px rather than turning
 * into a drawer — a drawer needs a trigger and a focus trap, which belongs to
 * the app, not the shell.
 */
export const AppShell = forwardRef<HTMLDivElement, AppShellProps>(function AppShell({
  header,
  sidebar,
  sidebarWidth = '15rem',
  contentAs: Content = 'main',
  contentLabel,
  contentId,
  skipLinkLabel,
  className,
  style,
  children,
  ...rest
}, ref) {
  const generatedId = useId();
  const targetId = contentId ?? `${generatedId}-content`;
  const contentRef = useRef<HTMLElement>(null);
  const hasChrome = header != null || sidebar != null;
  const skipLabel = skipLinkLabel === undefined ? (Content === 'main' && hasChrome ? 'Skip to content' : null) : skipLinkLabel;

  function skip(event: MouseEvent<HTMLAnchorElement>) {
    // Hash routers treat a fragment as a route; move focus without changing the URL.
    event.preventDefault();
    contentRef.current?.focus();
  }

  return (
    <>
      {skipLabel != null && (
        <a className="dhk-skiplink" href={`#${targetId}`} onClick={skip}>
          {skipLabel}
        </a>
      )}
      {header}
      <div
        ref={ref}
        className={cn('dhk-shell', sidebar == null && 'dhk-shell--no-side', header == null && 'dhk-shell--no-header', className)}
        style={{ ['--_side' as string]: sidebarWidth, ...style }}
        {...rest}
      >
        {sidebar != null && <div className="dhk-shell__side">{sidebar}</div>}
        <Content
          ref={contentRef as never}
          id={targetId}
          tabIndex={-1}
          className="dhk-shell__main"
          aria-label={Content === 'div' ? undefined : contentLabel}
        >
          {children}
        </Content>
      </div>
    </>
  );
});
