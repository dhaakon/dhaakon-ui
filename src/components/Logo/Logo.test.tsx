import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { Logo, LogoMark } from './Logo';

const axeRules = { rules: { region: { enabled: false } } };

describe('Logo', () => {
  it('names a mark-only logo through a role that supports a name', async () => {
    const { container } = render(<Logo markOnly />);
    expect(screen.getByRole('img', { name: 'Dhaakon' })).toBeInTheDocument();
    const result = await axe.run(container, axeRules);
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('names a mark-only link once', () => {
    render(<Logo markOnly href="/" wordmark="Dhaakon Research" />);
    expect(screen.getByRole('link', { name: 'Dhaakon Research' })).toHaveAttribute('href', '/');
  });

  it('announces the full lockup once, by its wordmark', () => {
    render(<Logo href="/" />);
    expect(screen.getByRole('link', { name: 'Dhaakon' })).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('keeps a standalone titled mark as a named image', () => {
    render(<LogoMark title="Dhaakon" />);
    expect(screen.getByRole('img', { name: 'Dhaakon' })).toBeInTheDocument();
  });
});

describe('Logo refs', () => {
  it('forwards refs to the lockup and to the mark', () => {
    const lockup = createRef<HTMLElement>();
    const mark = createRef<SVGSVGElement>();
    const { container } = render(<><Logo ref={lockup} href="/" /><LogoMark ref={mark} title="Dhaakon" /></>);
    expect(lockup.current).toBe(container.querySelector('a.dhk-logo'));
    expect(mark.current).toBe(screen.getByRole('img', { name: 'Dhaakon' }));
  });

  it('takes the colour of its surroundings as an outline, lettering included', () => {
    const { container, rerender } = render(<Logo variant="outline" />);
    expect(container.firstChild).toHaveClass('dhk-logo', 'dhk-logo--outline');
    rerender(<Logo />);
    expect(container.firstChild).not.toHaveClass('dhk-logo--outline');
  });
});
