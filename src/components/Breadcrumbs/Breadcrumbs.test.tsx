import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { Breadcrumb, Breadcrumbs } from './Breadcrumbs';

function Trail() {
  return (
    <Breadcrumbs>
      <Breadcrumb href="/console">Console</Breadcrumb>
      <Breadcrumb href="/console/services">Services</Breadcrumb>
      <Breadcrumb>brain</Breadcrumb>
    </Breadcrumbs>
  );
}

describe('Breadcrumbs', () => {
  it('is a labelled navigation landmark around an ordered list', async () => {
    const { container } = render(<Trail />);
    const nav = screen.getByRole('navigation', { name: 'Breadcrumbs' });
    expect(within(nav).getByRole('list')).toBeInTheDocument();
    expect(within(nav).getAllByRole('listitem')).toHaveLength(3);
    const result = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('marks the final crumb as the current page', () => {
    render(<Trail />);
    const current = screen.getByText('brain');
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Console' })).not.toHaveAttribute('aria-current');
  });

  it('draws separators between crumbs only', () => {
    const { container } = render(<Trail />);
    expect(container.querySelectorAll('.dhk-breadcrumb__sep')).toHaveLength(2);
    expect(container.querySelector('.dhk-breadcrumb[data-current] .dhk-breadcrumb__sep')).toBeNull();
  });

  it('accepts a custom landmark label and passes className to the list', () => {
    render(<Breadcrumbs aria-label="You are here" className="mine"><Breadcrumb>Home</Breadcrumb></Breadcrumbs>);
    const nav = screen.getByRole('navigation', { name: 'You are here' });
    expect(within(nav).getByRole('list')).toHaveClass('dhk-breadcrumbs', 'mine');
  });
});
