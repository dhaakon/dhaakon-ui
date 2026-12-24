import { useSyncExternalStore } from 'react';
import { useLocale } from 'react-aria/I18nProvider';

/** The kit's own wording is English, so that is what a page that does not say counts as. */
const FALLBACK = 'en-US';

function maximized(tag: string): Intl.Locale | null {
  try {
    return new Intl.Locale(tag).maximize();
  } catch {
    return null; // Not a language tag: `lang="english"`, `lang="en_US"`.
  }
}

/**
 * The language of the page. When its tag names no region, in the variety the
 * visitor uses: a page in `en` shows a British visitor British dates, while a
 * German visitor still gets English ones rather than German dates in English text.
 */
function readPageLocale(): string {
  const tag = document.documentElement.lang.trim();
  const page = maximized(tag || FALLBACK);
  if (!page) return FALLBACK;
  if (tag && new Intl.Locale(tag).region) return tag;
  const own = navigator.languages.find((candidate) => {
    const visitor = maximized(candidate);
    return visitor?.language === page.language && visitor.script === page.script;
  });
  return own ?? (tag || FALLBACK);
}

/** What React Aria falls back to when nothing above has set a locale. */
const readBrowserLocale = () => navigator.language || FALLBACK;

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('languagechange', onChange);
  return () => {
    observer.disconnect();
    window.removeEventListener('languagechange', onChange);
  };
}

/**
 * The locale for a provider that was not given one: that of the provider around
 * it (the kit's, or React Aria's own `I18nProvider`), else that of the page.
 */
export function useAmbientLocale(isNested: boolean): string {
  const { locale: inherited } = useLocale();
  const page = useSyncExternalStore(subscribe, readPageLocale, () => FALLBACK);
  const browser = useSyncExternalStore(subscribe, readBrowserLocale, () => FALLBACK);
  // React Aria does not say where a locale came from. One that differs from the
  // browser's was set by somebody.
  return isNested || inherited !== browser ? inherited : page;
}
