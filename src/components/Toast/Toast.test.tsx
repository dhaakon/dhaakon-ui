import { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../Dialog/Dialog';
import { Modal } from '../Modal/Modal';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

function Trigger({ duration = 1000 }: { duration?: number }) {
  const { toast } = useToast();
  return <button onClick={() => toast({ title: 'Run saved', duration })}>Save</button>;
}

afterEach(() => vi.useRealTimers());

describe('Toast lifecycle', () => {
  it('cleans all scheduled timeouts on unmount including StrictMode', () => {
    vi.useFakeTimers();
    const { unmount } = render(<StrictMode><ToastProvider><Trigger /></ToastProvider></StrictMode>);
    fireEvent.click(screen.getByText('Save'));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('pauses while hovered or focused and resumes only the remaining duration', () => {
    vi.useFakeTimers();
    render(<ToastProvider><Trigger /></ToastProvider>);
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveAttribute('aria-live', 'polite');
    fireEvent.click(screen.getByText('Save'));
    act(() => vi.advanceTimersByTime(400));
    const toast = screen.getByText('Run saved').closest('.dhk-toast')!;
    fireEvent.mouseEnter(toast);
    fireEvent.focus(screen.getByRole('button', { name: 'Dismiss Run saved' }));
    act(() => vi.advanceTimersByTime(5000));
    fireEvent.mouseLeave(toast);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText('Run saved')).toBeInTheDocument();
    fireEvent.blur(screen.getByRole('button', { name: 'Dismiss Run saved' }), { relatedTarget: screen.getByText('Save') });
    act(() => vi.advanceTimersByTime(599));
    expect(screen.getByText('Run saved')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Run saved')).not.toBeInTheDocument();
  });

  it('keeps duration-zero notifications until dismissed', () => {
    vi.useFakeTimers();
    render(<ToastProvider><Trigger duration={0} /></ToastProvider>);
    fireEvent.click(screen.getByText('Save'));
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(60_000));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Run saved' }));
    expect(screen.queryByText('Run saved')).not.toBeInTheDocument();
  });

  it('keeps timing later toasts after one was dismissed under the pointer', async () => {
    // Real timers: user-event moves the pointer onto the toast and focuses its button
    // before the click, exactly the state a removed element never gets to undo.
    const user = userEvent.setup();
    render(<ToastProvider><Trigger duration={150} /></ToastProvider>);
    await user.click(screen.getByText('Save'));
    await user.click(screen.getByRole('button', { name: 'Dismiss Run saved' }));
    expect(screen.queryByText('Run saved')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Save'));
    expect(screen.getByText('Run saved')).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByText('Run saved')).not.toBeInTheDocument();
  });
});

function Fire({ options }: { options: ToastOptions[] }) {
  const { toast } = useToast();
  return <button onClick={() => options.forEach((option) => toast(option))}>Fire</button>;
}

describe('Toast queue', () => {
  it('shows at most `limit` toasts and starts a waiting toast\'s clock only once it is shown', () => {
    vi.useFakeTimers();
    const options = ['One', 'Two', 'Three'].map((title) => ({ title, duration: 1000 }));
    render(<ToastProvider limit={2}><Fire options={options} /></ToastProvider>);
    fireEvent.click(screen.getByText('Fire'));
    expect(screen.getByText('One')).toBeInTheDocument();
    expect(screen.getByText('Two')).toBeInTheDocument();
    expect(screen.queryByText('Three')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByText('One')).not.toBeInTheDocument();
    expect(screen.getByText('Three')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(999));
    expect(screen.getByText('Three')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Three')).not.toBeInTheDocument();
  });
});

describe('Toast region', () => {
  it('is one region however many providers are nested', () => {
    render(
      <ToastProvider>
        <ToastProvider>
          <Fire options={[{ title: 'From the inner scope', duration: 0 }]} />
        </ToastProvider>
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('Fire'));
    const regions = screen.getAllByRole('region', { name: 'Notifications' });
    expect(regions).toHaveLength(1);
    expect(within(regions[0]).getByText('From the inner scope')).toBeInTheDocument();
  });

  it('moves focus to the next toast, then back to where it came from, as toasts are dismissed', async () => {
    const user = userEvent.setup();
    render(<ToastProvider><Fire options={[{ title: 'One', duration: 0 }, { title: 'Two', duration: 0 }]} /></ToastProvider>);
    const origin = screen.getByText('Fire');
    await user.click(origin);
    expect(origin).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Dismiss One' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Dismiss Two' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(origin).toHaveFocus();
  });

  it('takes its wording from the provider, for other languages', () => {
    render(<ToastProvider label="Benachrichtigungen" closeLabel="Schließen"><Fire options={[{ title: 'Gespeichert', duration: 0 }]} /></ToastProvider>);
    fireEvent.click(screen.getByText('Fire'));
    const region = screen.getByRole('region', { name: 'Benachrichtigungen' });
    expect(within(region).getByRole('button', { name: 'Schließen Gespeichert' })).toBeInTheDocument();
  });
});

describe('Toast over modal surfaces', () => {
  it('stays usable over a Modal: not inert, and dismissing it does not dismiss the modal', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <ToastProvider>
        <Modal isOpen onOpenChange={onOpenChange} title="Export">
          <Fire options={[{ title: 'Copied', duration: 0 }]} />
        </Modal>
      </ToastProvider>,
    );
    await user.click(await screen.findByText('Fire'));
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region.closest('[inert]')).toBeNull();
    expect(region.closest('[aria-hidden="true"]')).toBeNull();
    await user.click(within(region).getByRole('button', { name: 'Dismiss Copied' }));
    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('moves into an open native Dialog, which would otherwise cover it and make it inert', () => {
    // jsdom has no top layer; what can be checked is where the region is rendered.
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
    function Example({ open }: { open: boolean }) {
      return (
        <ToastProvider>
          <Fire options={[{ title: 'Copied', duration: 0 }]} />
          <Dialog isOpen={open} onOpenChange={() => {}} title="Export">Body</Dialog>
        </ToastProvider>
      );
    }
    const { rerender } = render(<Example open={false} />);
    fireEvent.click(screen.getByText('Fire'));
    const dialog = document.querySelector('dialog')!;
    expect(dialog.contains(screen.getByText('Copied'))).toBe(false);
    rerender(<Example open />);
    expect(dialog.contains(screen.getByText('Copied'))).toBe(true);
    expect(screen.getAllByRole('region', { name: 'Notifications', hidden: true })).toHaveLength(1);
    rerender(<Example open={false} />);
    expect(dialog.contains(screen.getByText('Copied'))).toBe(false);
    expect(screen.getByText('Copied')).toBeInTheDocument();
  });
});

