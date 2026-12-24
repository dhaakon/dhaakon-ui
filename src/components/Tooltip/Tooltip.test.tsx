import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  // First on purpose: once any tooltip has shown, React Aria opens the next one without a delay.
  it('opens on hover after the delay it was given', async () => {
    // user-event waits on real timeouts between pointer actions, so the clock keeps running.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ delay: null });
      render(<Tooltip content="Hint" delay={400}><Button>Redeploy</Button></Tooltip>);
      // React Aria ignores hover until a real pointer has moved.
      await user.pointer([{ target: document.body }, { target: screen.getByRole('button') }]);
      act(() => { vi.advanceTimersByTime(200); });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      act(() => { vi.advanceTimersByTime(300); });
      expect(screen.getByRole('tooltip')).toHaveTextContent('Hint');
    } finally {
      vi.useRealTimers();
    }
  });

  it('describes its trigger on keyboard focus and reports open changes', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Tooltip content="Rebuilds the image." onOpenChange={onOpenChange}><Button>Redeploy</Button></Tooltip>);
    await user.tab();
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Rebuilds the image.');
    expect(screen.getByRole('button', { name: 'Redeploy' })).toHaveAccessibleDescription('Rebuilds the image.');
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('stays closed while disabled', async () => {
    const user = userEvent.setup();
    render(<Tooltip content="Rebuilds the image." isDisabled><Button>Redeploy</Button></Tooltip>);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Redeploy' })).toHaveFocus();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('is controllable: the parent decides whether it is open', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Tooltip content="Hint" isOpen={false} onOpenChange={onOpenChange}><Button>Redeploy</Button></Tooltip>);
    await user.tab();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    rerender(<Tooltip content="Hint" isOpen onOpenChange={onOpenChange}><Button>Redeploy</Button></Tooltip>);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Hint');
  });

  it('shows nothing when there is nothing to say', async () => {
    const user = userEvent.setup();
    const hint: string | undefined = undefined;
    render(<Tooltip content={hint}><Button>Redeploy</Button></Tooltip>);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Redeploy' })).toHaveFocus();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('does not remount its trigger when the content comes and goes', async () => {
    const user = userEvent.setup();
    function Example() {
      const [saved, setSaved] = useState(false);
      return <Tooltip content={saved ? 'Saved a moment ago' : undefined}><Button onClick={() => setSaved((now) => !now)}>Save</Button></Tooltip>;
    }
    render(<Example />);
    const button = screen.getByRole('button', { name: 'Save' });
    await user.tab();
    for (let press = 0; press < 3; press += 1) {
      await user.keyboard('{Enter}');
      expect(screen.getByRole('button', { name: 'Save' })).toBe(button);
      expect(button).toHaveFocus();
    }
  });

  it.each(['uncontrolled', 'controlled'])('closes when its content runs out and does not come back by itself (%s)', async (kind) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    function Example({ content }: { content?: string }) {
      const [isOpen, setOpen] = useState(false);
      const state = kind === 'controlled' ? { isOpen } : {};
      return <Tooltip {...state} onOpenChange={(open) => { onOpenChange(open); setOpen(open); }} content={content}><Button>Retry</Button></Tooltip>;
    }
    const { rerender } = render(<Example content="Offline" />);
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Offline');
    rerender(<Example />);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.getByRole('button', { name: 'Retry' })).not.toHaveAttribute('aria-describedby');
    rerender(<Example content="Offline again" />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    // Still a working tooltip.
    await user.tab();
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Offline again');
  });

  it('waits for its content when it is open from the start', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Tooltip defaultOpen onOpenChange={onOpenChange} content=""><Button>Retry</Button></Tooltip>);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    rerender(<Tooltip defaultOpen onOpenChange={onOpenChange} content="Ready"><Button>Retry</Button></Tooltip>);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Ready');
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
