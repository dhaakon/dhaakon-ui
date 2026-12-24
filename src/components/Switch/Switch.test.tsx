import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './Switch';

describe('Switch', () => {
  it('passes style, data attributes and the ref through to its root', () => {
    const ref = createRef<HTMLLabelElement>();
    render(<Switch ref={ref} style={{ marginTop: 8 }} data-testid="auto" className="mine">Auto-restart</Switch>);
    const root = screen.getByTestId('auto');
    expect(root).toBe(ref.current);
    expect(root.style.marginTop).toBe('8px');
    expect(root).toHaveClass('dhk-switch', 'mine');
  });

  it('keeps a caller style when the label is placed first', () => {
    render(<Switch labelPosition="start" style={{ marginTop: 8 }} data-testid="auto">Auto-restart</Switch>);
    const root = screen.getByTestId('auto');
    expect(root.style.marginTop).toBe('8px');
    // The layout comes from the stylesheet, not an inline style that would win over the caller's.
    expect(root.style.gridTemplateColumns).toBe('');
    expect(root).toHaveAttribute('data-label-position', 'start');
    expect(root.lastElementChild).toHaveClass('dhk-switch__track');
  });

  it('renders no empty label when it is named by aria-label', () => {
    render(<Switch aria-label="Auto-restart" data-testid="bare" />);
    expect(screen.getByRole('switch', { name: 'Auto-restart' })).toBeInTheDocument();
    expect(screen.getByTestId('bare').querySelector('.dhk-switch__label')).toBeNull();
  });

  it('toggles from the keyboard and reports the new state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch onChange={onChange}>Auto-restart</Switch>);
    await user.tab();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('switch')).toBeChecked();
  });
});
