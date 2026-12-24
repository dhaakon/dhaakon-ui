import { StrictMode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { I18nProvider } from 'react-aria-components';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DhaakonProvider } from './DhaakonProvider';
import { Modal } from '../Modal/Modal';
import { NumberField } from '../NumberField/NumberField';

describe('DhaakonProvider', () => {
  it('provides explicit theme, density and locale without mutating the document theme', () => {
    render(<DhaakonProvider theme="dark" density="compact" locale="ar-AE"><span>Instrument</span></DhaakonProvider>);
    const scope = screen.getByText('Instrument').closest('.dhk-root');
    expect(scope).toHaveAttribute('data-theme', 'dark');
    expect(scope).toHaveAttribute('data-density', 'compact');
    expect(scope).toHaveAttribute('dir', 'rtl');
    expect(scope).toHaveAttribute('lang', 'ar-AE');
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('supports independent nested scopes and cleans all portal hosts under StrictMode', () => {
    const view = render(<StrictMode><DhaakonProvider theme="dark"><DhaakonProvider theme="light">Nested</DhaakonProvider></DhaakonProvider></StrictMode>);
    expect(screen.getByText('Nested')).toHaveClass('dhk-light');
    expect(document.querySelectorAll('[data-dhk-portal]')).toHaveLength(2);
    view.unmount();
    expect(document.querySelectorAll('[data-dhk-portal]')).toHaveLength(0);
  });

  it('renders Aria overlays in the provider-owned body host', async () => {
    const view = render(<DhaakonProvider theme="dark"><Modal isOpen title="Instrument details">Metadata</Modal></DhaakonProvider>);
    expect((await screen.findByRole('dialog')).closest('[data-dhk-portal]')).not.toBeNull();
    view.unmount();
    expect(document.querySelectorAll('[data-dhk-portal]')).toHaveLength(0);
  });
});

describe('DhaakonProvider locale', () => {
  /** A visitor whose browser is set to these languages, on a page with this `lang`. */
  function visit(languages: string[], lang: string) {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(languages[0]);
    document.documentElement.lang = lang;
    // React Aria reads the browser's language once, and again when it changes.
    window.dispatchEvent(new Event('languagechange'));
  }
  const scope = () => {
    const root = screen.getByTestId('scope');
    return [root.lang, root.dir];
  };
  const app = <DhaakonProvider data-testid="scope"><span>English copy</span></DhaakonProvider>;

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('lang');
    window.dispatchEvent(new Event('languagechange'));
  });

  it.each([
    { languages: ['de-DE', 'de'], lang: 'en', expected: ['en', 'ltr'] },
    { languages: ['ar-EG'], lang: 'en', expected: ['en', 'ltr'] },
    { languages: ['ar-EG'], lang: '', expected: ['en-US', 'ltr'] },
    // The visitor's own variety of the page's language, wherever it is in their list.
    { languages: ['en-GB', 'en'], lang: 'en', expected: ['en-GB', 'ltr'] },
    { languages: ['de-DE', 'en-GB'], lang: '', expected: ['en-GB', 'ltr'] },
    // The page named a region, or uses another script than the visitor.
    { languages: ['en-GB'], lang: 'en-US', expected: ['en-US', 'ltr'] },
    { languages: ['zh-TW'], lang: 'zh-Hans', expected: ['zh-Hans', 'ltr'] },
    { languages: ['en-US'], lang: 'ar', expected: ['ar', 'rtl'] },
    { languages: ['fr-FR'], lang: 'en_US', expected: ['en-US', 'ltr'] },
  ])('without a locale follows a page in "$lang" for a visitor using $languages', ({ languages, lang, expected }) => {
    render(app);
    act(() => visit(languages, lang));
    expect(scope()).toEqual(expected);
  });

  it('formats in the language it stamps', () => {
    render(<DhaakonProvider data-testid="scope"><NumberField label="Budget" defaultValue={1234.5} /></DhaakonProvider>);
    act(() => visit(['de-DE'], 'en'));
    expect(screen.getByRole('textbox', { name: 'Budget' })).toHaveValue('1,234.5');
    act(() => visit(['en-US'], 'de'));
    expect(screen.getByRole('textbox', { name: 'Budget' })).toHaveValue('1.234,5');
  });

  it('takes the locale of a provider around it, the kit\'s or React Aria\'s, before that of the page', () => {
    const view = render(<DhaakonProvider locale="de-DE"><DhaakonProvider data-testid="scope">Inner</DhaakonProvider></DhaakonProvider>);
    act(() => visit(['de-DE'], 'en'));
    expect(scope()).toEqual(['de-DE', 'ltr']);
    view.unmount();
    render(<I18nProvider locale="ar-EG">{app}</I18nProvider>);
    expect(scope()).toEqual(['ar-EG', 'rtl']);
  });

  it('does not remount the app when the locale settles', () => {
    render(app);
    const copy = screen.getByText('English copy');
    act(() => visit(['de-DE'], 'fr'));
    expect(scope()).toEqual(['fr', 'ltr']);
    expect(screen.getByText('English copy')).toBe(copy);
  });

  it('renders the same markup on the server whatever language the server runs in', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE');
    expect(renderToString(app)).toContain('dir="ltr" lang="en-US"');
  });

  it('passes id, style and other attributes to its element', () => {
    render(<DhaakonProvider id="app" style={{ minHeight: '100vh' }} data-testid="scope">App</DhaakonProvider>);
    expect(screen.getByTestId('scope')).toHaveAttribute('id', 'app');
    expect(screen.getByTestId('scope')).toHaveStyle({ minHeight: '100vh' });
    expect(screen.getByTestId('scope')).toHaveClass('dhk-root');
  });
});
