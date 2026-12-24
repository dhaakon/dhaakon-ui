'use client';

import { createContext, useCallback, useContext, useEffect, useState, type HTMLAttributes, type ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { useLocale } from 'react-aria/I18nProvider';
import { UNSAFE_PortalProvider } from 'react-aria/PortalProvider';
import { cn } from '../../lib/cn';
import { ToastProvider, type ToastProviderProps } from '../Toast/Toast';
import { useAmbientLocale } from './pageLocale';

export interface DhaakonProviderProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'dir' | 'lang'> {
  children: ReactNode;
  /**
   * Force a theme. Omit to follow the `data-theme` attribute on `<html>`
   * (or the OS setting when that is absent).
   */
  theme?: 'light' | 'dark';
  /** Opt-in compact controls for dense instruments. Inherits when omitted. */
  density?: 'comfortable' | 'compact';
  /**
   * BCP 47 locale for formatting, reading direction and keyboard direction. It
   * is also stamped on the element as `lang` and `dir`, so it should be the
   * language of the content.
   *
   * Omit it to follow the provider around this one or, for the outermost, the
   * `lang` of the page (`en-US` when the page has none). A page `lang` without a
   * region takes the visitor's: on an `en` page a British visitor gets British
   * dates. During server rendering the page is not visible and `en-US` is used,
   * so pass `locale` when the page is in another language.
   */
  locale?: string;
  /** Render as a different element. Default `div`. */
  as?: 'div' | 'main' | 'body';
  /** Skip mounting the toast portal (if you mount `<ToastProvider>` yourself). */
  disableToasts?: boolean;
  /** Options for the built-in toast region: how many show at once, and its wording. */
  toasts?: Omit<ToastProviderProps, 'children'>;
}

/** Whether there is a kit provider above, which has settled the locale already. */
const NestedContext = createContext(false);

/**
 * Root wrapper for any dhaakon-network app. Establishes the `.dhk-root`
 * baseline (Plex, paper ground, box-sizing), an optional theme scope, and
 * the toast host. Requires `import '@dhaakon/ui/styles.css'` once at the
 * app entry.
 */
export function DhaakonProvider({ locale, ...props }: DhaakonProviderProps) {
  const ambient = useAmbientLocale(useContext(NestedContext));
  return (
    <NestedContext.Provider value>
      <I18nProvider locale={locale ?? ambient}>
        <ProviderScope {...props} />
      </I18nProvider>
    </NestedContext.Provider>
  );
}

function ProviderScope({
  children,
  theme,
  density,
  as: Tag = 'div',
  className,
  disableToasts,
  toasts,
  ...rest
}: Omit<DhaakonProviderProps, 'locale'>) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const { locale, direction } = useLocale();
  const getContainer = useCallback(() => portal, [portal]);
  const scopeClass = cn('dhk-root', theme === 'dark' && 'dhk-dark', theme === 'light' && 'dhk-light', className);

  useEffect(() => {
    if (!root) return;
    const host = document.createElement('div');
    host.className = 'dhk-root dhk-portal-host';
    host.setAttribute('data-dhk-portal', '');
    // A provider can sit inside a modal surface. A native one makes the rest of
    // the page inert, so the host goes inside it; React Aria's hide whatever is
    // added to the page while they are open, except what carries this mark.
    const dialog = root.closest('dialog');
    if (root.closest('[role="dialog"], [role="alertdialog"]')) host.setAttribute('data-react-aria-top-layer', 'true');
    (dialog?.querySelector(':scope > .dhk-dialog__layer') ?? dialog ?? document.body).append(host);
    setPortal(host);
    let applied = '';
    const sync = () => {
      // Portals escape clipping/stacking ancestors, but retain the originating
      // scope's tokens, including nested themes and consumer overrides.
      const computed = getComputedStyle(root);
      const declarations: string[] = [];
      for (let index = 0; index < computed.length; index++) {
        const property = computed.item(index);
        if (property.startsWith('--dhk-')) declarations.push(`${property}:${computed.getPropertyValue(property)}`);
      }
      declarations.push(`color-scheme:${computed.colorScheme}`);
      const next = declarations.join(';');
      // Most notifications change nothing; leave the host's style alone when they do not.
      if (next !== applied) {
        applied = next;
        host.style.cssText = next;
      }
      if (host.dir !== root.dir) host.dir = root.dir;
      if (host.lang !== root.lang) host.lang = root.lang;
    };
    sync();
    // Reading every computed token is not free: one read per frame, however many
    // resize events or attribute changes arrive in it.
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
    };
    const observer = new MutationObserver(schedule);
    // Observe scope ancestors only, not animation mutations throughout the app.
    let ancestor: HTMLElement | null = root;
    while (ancestor) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-density', 'dir', 'lang'] });
      ancestor = ancestor.parentElement;
    }
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    preference.addEventListener('change', schedule);
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      preference.removeEventListener('change', schedule);
      window.removeEventListener('resize', schedule);
      host.remove();
    };
  }, [root]);

  const content = disableToasts ? children : <ToastProvider {...toasts}>{children}</ToastProvider>;
  return (
    <Tag
      {...rest}
      ref={setRoot}
      className={scopeClass}
      data-theme={theme}
      data-density={density}
      dir={direction}
      lang={locale}
    >
      <UNSAFE_PortalProvider getContainer={getContainer}>{content}</UNSAFE_PortalProvider>
    </Tag>
  );
}
