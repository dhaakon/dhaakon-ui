import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DataView } from './DataView';
import { ErrorPage } from './ErrorPage';
import { FormSection, SettingRow } from './Form';
import { OfferCard } from '../site/OfferCard';
import { ProcessStep } from '../site/ProcessStep';
import { ProgramCard } from '../site/ProgramCard';
import { InlineCTA } from './InlineCTA';
import { LoginPanel } from './LoginPanel';

describe('DataView', () => {
  it('frames a toolbar, a body and pagination, and passes attributes to its root', () => {
    render(
      <DataView data-testid="view" id="services" className="mine" toolbar={<div>toolbar</div>} pagination={<div>pagination</div>}>
        <table><tbody><tr><td>row</td></tr></tbody></table>
      </DataView>,
    );
    const view = screen.getByTestId('view');
    expect(view).toHaveAttribute('id', 'services');
    expect(view).toHaveClass('dhk-dataview', 'mine');
    expect(view).toHaveTextContent('toolbarrowpagination');
  });

  it('keeps the toolbar and drops the pagination when empty, and marks a refetch as busy', () => {
    const { rerender } = render(
      <DataView isEmpty empty={<p>No services match</p>} toolbar={<div>toolbar</div>} pagination={<div>pagination</div>}>
        <p>rows</p>
      </DataView>,
    );
    expect(screen.getByText('toolbar')).toBeInTheDocument();
    expect(screen.getByText('No services match')).toBeInTheDocument();
    expect(screen.queryByText('rows')).toBeNull();
    expect(screen.queryByText('pagination')).toBeNull();
    rerender(<DataView isLoading><p>rows</p></DataView>);
    expect(screen.getByText('rows').parentElement).toHaveAttribute('aria-busy', 'true');
  });

});

describe('LoginPanel', () => {
  it('is a named form that can post without JavaScript, with a heading level the page chooses', () => {
    render(
      <LoginPanel title="Sign in" headingLevel={2} action="/session" method="post" noValidate id="login" data-testid="panel" className="mine" submit={<button type="submit">Sign in</button>}>
        <input name="email" aria-label="Email" />
      </LoginPanel>,
    );
    const form = screen.getByRole('form', { name: 'Sign in' });
    expect(form).toHaveAttribute('action', '/session');
    expect(form).toHaveAttribute('method', 'post');
    expect(form).toHaveAttribute('novalidate');
    expect(screen.getByRole('heading', { level: 2, name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByTestId('panel')).toHaveClass('dhk-authpanel', 'mine');
    expect(screen.getByTestId('panel')).toHaveAttribute('id', 'login');
  });

  it('still calls onSubmit', () => {
    const submit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(<LoginPanel onSubmit={submit} submit={<button type="submit">Go</button>}><input aria-label="Email" /></LoginPanel>);
    screen.getByRole('button', { name: 'Go' }).click();
    expect(submit).toHaveBeenCalledTimes(1);
  });
});

describe('heading levels and grouping', () => {
  it('ErrorPage and FormSection take the level the page outline needs', () => {
    render(
      <>
        <ErrorPage title="Could not reach the API." headingLevel={2} />
        <FormSection title="General" headingLevel={2}><input aria-label="Team name" /></FormSection>
      </>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Could not reach the API.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'General' })).toBeInTheDocument();
  });

  it.each([
    { name: 'InlineCTA', element: (level?: 2) => <InlineCTA title="Title" headingLevel={level} /> },
    { name: 'OfferCard', element: (level?: 2) => <OfferCard index="01" title="Title" headingLevel={level} /> },
    { name: 'ProgramCard', element: (level?: 2) => <ProgramCard index={1} total={4} name="Title" headingLevel={level} /> },
    { name: 'ProcessStep', element: (level?: 2) => <ProcessStep index="01" title="Title" headingLevel={level} /> },
  ])('$name titles are headings, of the level the page outline needs', ({ element }) => {
    const { rerender } = render(element());
    expect(screen.getByRole('heading', { level: 3, name: 'Title' })).toBeInTheDocument();
    rerender(element(2));
    expect(screen.getByRole('heading', { level: 2, name: 'Title' })).toBeInTheDocument();
  });

  it('FormSection groups its fields under its title', () => {
    render(<FormSection title="General" description="How this team appears."><input aria-label="Team name" /></FormSection>);
    const group = screen.getByRole('group', { name: 'General' });
    expect(group).toHaveAccessibleDescription('How this team appears.');
    expect(group).toContainElement(screen.getByRole('textbox', { name: 'Team name' }));
  });

  it('SettingRow can hand its title and description to the control as its name and description', () => {
    render(
      <SettingRow
        title="Auto-restart containers"
        description="Recreate a container when its health check fails."
        control={(labelling) => <input type="checkbox" {...labelling} />}
      />,
    );
    const control = screen.getByRole('checkbox', { name: 'Auto-restart containers' });
    expect(control).toHaveAccessibleDescription('Recreate a container when its health check fails.');
  });

  it('InlineCTA ink is a nested dark scope, so what is placed in it stays legible', () => {
    render(<InlineCTA variant="ink" title="Finish setup" data-testid="cta" />);
    expect(screen.getByTestId('cta')).toHaveClass('dhk-inlinecta--ink', 'dhk-dark');
  });
});
