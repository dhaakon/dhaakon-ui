import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from './Alert';

describe('Alert', () => {
  it('announces urgent tones assertively and the rest politely', () => {
    render(<><Alert tone="danger" title="Build failed" /><Alert tone="info" title="Update available" /></>);
    expect(screen.getByRole('alert')).toHaveTextContent('Build failed');
    expect(screen.getByRole('status')).toHaveTextContent('Update available');
  });

  it('dismisses from a button worded by the caller', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Alert title="Memory pressure" onClose={onClose} closeLabel="Masquer" />);
    await user.click(screen.getByRole('button', { name: 'Masquer' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('forwards its ref and lets the caller choose the role', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Alert ref={ref} tone="danger" title="Static notice" role="note" aria-live="off" data-testid="notice" />);
    expect(ref.current).toBe(screen.getByTestId('notice'));
    expect(ref.current).toHaveAttribute('role', 'note');
    expect(ref.current).toHaveAttribute('aria-live', 'off');
  });
});
