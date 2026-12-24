import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';
import { HeaderNav } from './HeaderNav';
import { SidebarNav } from './SidebarNav';

describe('AppShell landmarks', () => {
  it('preserves a main landmark by default', () => {
    render(<AppShell>Application</AppShell>);
    expect(screen.getByRole('main')).toHaveTextContent('Application');
  });

  it('can be embedded without creating a nested main', () => {
    render(<main><AppShell contentAs="section" contentLabel="Application example">Preview</AppShell></main>);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Application example' })).toHaveTextContent('Preview');
  });

  it('does not put an accessible name on a generic content element', () => {
    const { container } = render(<AppShell contentAs="div" contentLabel="Ignored">Preview</AppShell>);
    expect(container.querySelector('.dhk-shell__main')).not.toHaveAttribute('aria-label');
  });
});

describe('AppShell skip link', () => {
  const header = <HeaderNav brand="Dhaakon" links={[{ label: 'Console', href: '/console' }]} />;
  const sidebar = <SidebarNav groups={[{ items: [{ label: 'Instance', href: '/instance' }] }]} />;

  it('is the first tab stop and moves focus past the header and sidebar without touching the URL', async () => {
    const user = userEvent.setup();
    render(<AppShell header={header} sidebar={sidebar}>Content</AppShell>);
    const before = window.location.href;
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    expect(skip.getAttribute('href')).toBe(`#${screen.getByRole('main').id}`);
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.href).toBe(before);
  });

  it('is omitted when there is nothing to skip, when embedded, or when disabled', () => {
    const { rerender } = render(<AppShell>Content</AppShell>);
    expect(screen.queryByRole('link', { name: 'Skip to content' })).toBeNull();
    rerender(<AppShell header={header} contentAs="section" contentLabel="Example">Content</AppShell>);
    expect(screen.queryByRole('link', { name: 'Skip to content' })).toBeNull();
    rerender(<AppShell header={header} skipLinkLabel={null}>Content</AppShell>);
    expect(screen.queryByRole('link', { name: 'Skip to content' })).toBeNull();
    rerender(<AppShell header={header} contentAs="section" contentLabel="Example" contentId="app" skipLinkLabel="Zum Inhalt">Content</AppShell>);
    expect(screen.getByRole('link', { name: 'Zum Inhalt' })).toHaveAttribute('href', '#app');
  });

  it('keeps consumer style and the sidebar width together, and wraps the sidebar in the shell-owned column', () => {
    const { container } = render(<AppShell sidebar={sidebar} sidebarWidth="18rem" style={{ marginTop: 4 }} data-testid="shell">Content</AppShell>);
    const shell = screen.getByTestId('shell');
    expect(shell.style.getPropertyValue('--_side')).toBe('18rem');
    expect(shell.style.marginTop).toBe('4px');
    expect(container.querySelector('.dhk-shell__side nav')).not.toBeNull();
  });
});
