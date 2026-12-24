import { forwardRef, useId, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface SidebarNavItem {
  label: ReactNode;
  /** With an `href` the item is a real link; without one it is a button. */
  href?: string;
  /** For links that leave the app. */
  target?: string;
  rel?: string;
  /**
   * Runs on click. Receives the event, so a client-side router can call
   * `event.preventDefault()` and navigate itself while the `href` keeps
   * middle-click and "open in new tab" working.
   */
  onSelect?: (event: MouseEvent<HTMLElement>) => void;
  icon?: ReactNode;
  /** Trailing count — open issues, running containers. */
  count?: ReactNode;
  current?: boolean;
}

export interface SidebarNavGroup {
  label?: ReactNode;
  items: readonly SidebarNavItem[];
}

export interface SidebarNavProps extends HTMLAttributes<HTMLElement> {
  groups: readonly SidebarNavGroup[];
  /** Names the landmark. Required when the page has more than one nav. */
  label?: string;
}

/**
 * Grouped sidebar navigation with active state and trailing counts.
 *
 * Items render as links when given an `href` and as buttons otherwise —
 * a nav item that only runs JavaScript is not a link, and pretending
 * otherwise breaks middle-click and "open in new tab".
 *
 * Each group is a list named by its heading. The component is only the
 * navigation: `AppShell`'s `sidebar` slot is what makes it sticky and
 * scrollable beside the content.
 */
export const SidebarNav = forwardRef<HTMLElement, SidebarNavProps>(function SidebarNav({ groups, label = 'Sections', className, ...rest }, ref) {
  const baseId = useId();
  return (
    <nav ref={ref} className={cn('dhk-sidenav', className)} aria-label={label} {...rest}>
      {groups.map((g, gi) => {
        const headingId = g.label != null ? `${baseId}-group-${gi}` : undefined;
        return (
          <div className="dhk-sidenav__section" key={gi}>
            {g.label != null && <div className="dhk-sidenav__group" id={headingId}>{g.label}</div>}
            <ul className="dhk-sidenav__list" aria-labelledby={headingId}>
              {g.items.map((it, i) => {
                const inner = (
                  <>
                    {it.icon != null && <span className="dhk-sidenav__icon" aria-hidden>{it.icon}</span>}
                    <span className="dhk-sidenav__label">{it.label}</span>
                    {it.count != null && <span className="dhk-sidenav__count">{it.count}</span>}
                  </>
                );
                return (
                  <li key={i}>
                    {it.href != null ? (
                      <a
                        href={it.href}
                        target={it.target}
                        rel={it.rel}
                        className="dhk-sidenav__item"
                        aria-current={it.current ? 'page' : undefined}
                        onClick={it.onSelect}
                      >
                        {inner}
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="dhk-sidenav__item"
                        aria-current={it.current ? 'page' : undefined}
                        onClick={it.onSelect}
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
});
