import { forwardRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { LogoMark } from '../components/Logo/Logo';

export interface HeaderNavLink {
  label: ReactNode;
  href: string;
  /** For links that leave the app. */
  target?: string;
  rel?: string;
  /**
   * Runs on click. Receives the event, so a client-side router can call
   * `event.preventDefault()` and navigate itself.
   */
  onSelect?: (event: MouseEvent<HTMLElement>) => void;
  current?: boolean;
}

export interface HeaderNavProps extends HTMLAttributes<HTMLElement> {
  brand: ReactNode;
  /**
   * Mark before the brand. Defaults to the dhaakon monogram; pass `null` to
   * drop it, or your own element to replace it.
   */
  mark?: ReactNode;
  links?: readonly HeaderNavLink[];
  /** Names the link landmark. Default "Primary". */
  label?: string;
  /** Right-hand slot: search, notifications, an avatar menu. */
  end?: ReactNode;
}

/**
 * The top bar: brand, primary links, and a slot for account controls.
 *
 * `aria-current="page"` marks the active link, so it is announced as the
 * current location rather than merely looking different. When the links do not
 * fit they scroll inside the bar; the brand and the end slot stay put.
 */
export const HeaderNav = forwardRef<HTMLElement, HeaderNavProps>(function HeaderNav({
  brand,
  mark = <LogoMark size={20} />,
  links = [],
  label = 'Primary',
  end,
  className,
  ...rest
}, ref) {
  return (
    <header ref={ref} className={cn('dhk-headernav', className)} {...rest}>
      <span className="dhk-headernav__brand">
        {mark != null && <span className="dhk-headernav__mark" aria-hidden>{mark}</span>}
        {brand}
      </span>
      {links.length > 0 && (
        <nav className="dhk-headernav__links" aria-label={label}>
          {links.map((l, i) => (
            <a
              key={i}
              href={l.href}
              target={l.target}
              rel={l.rel}
              aria-current={l.current ? 'page' : undefined}
              onClick={l.onSelect}
            >
              {l.label}
            </a>
          ))}
        </nav>
      )}
      {end != null && <div className="dhk-headernav__end">{end}</div>}
    </header>
  );
});
