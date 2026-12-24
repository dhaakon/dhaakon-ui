import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('forwards its ref and DOM attributes to the element', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Badge ref={ref} tone="success" dot id="state" data-testid="badge">Running</Badge>);
    expect(ref.current).toBe(screen.getByTestId('badge'));
    expect(ref.current).toHaveAttribute('id', 'state');
    expect(ref.current).toHaveClass('dhk-badge', 'dhk-badge--success');
    expect(ref.current!.querySelector('.dhk-badge__dot')).toHaveAttribute('aria-hidden', 'true');
  });
});
