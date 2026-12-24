import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton, Spinner } from './Spinner';

describe('Spinner', () => {
  it('is a named status by default and plain decoration when its label is null', () => {
    render(<><Spinner /><Spinner label={null} /></>);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });
});

describe('Skeleton', () => {
  it('passes DOM attributes and its ref through, for one line and for several', () => {
    const one = createRef<HTMLSpanElement>();
    const many = createRef<HTMLSpanElement>();
    render(<><Skeleton ref={one} data-testid="one" /><Skeleton ref={many} text lines={3} data-testid="many" id="bio" /></>);
    expect(one.current).toBe(screen.getByTestId('one'));
    expect(many.current).toBe(screen.getByTestId('many'));
    expect(many.current).toHaveAttribute('id', 'bio');
    expect(many.current).toHaveAttribute('aria-hidden', 'true');
    expect(many.current!.querySelectorAll('.dhk-skeleton--text')).toHaveLength(3);
  });

  it('shortens only the last of several lines', () => {
    render(<Skeleton text lines={3} width="80%" data-testid="many" />);
    const widths = Array.from(screen.getByTestId('many').children).map((line) => (line as HTMLElement).style.width);
    expect(widths).toEqual(['80%', '80%', '65%']);
  });
});
