import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../components/Button/Button';
import { ConfirmDialog } from './ConfirmDialog';

const phrase = 'postgres-data';

describe('ConfirmDialog', () => {
  it('asks for the phrase again after the parent closes and reopens a controlled dialog', async () => {
    const user = userEvent.setup();
    const props = { title: 'Drop volume?', confirmText: phrase, confirmLabel: 'Drop volume' };
    const { rerender } = render(<ConfirmDialog {...props} isOpen />);
    await user.type(await screen.findByRole('textbox'), phrase);
    expect(screen.getByRole('button', { name: 'Drop volume' })).toBeEnabled();
    // The parent closes it itself (after its own request finished), not through onOpenChange.
    rerender(<ConfirmDialog {...props} isOpen={false} />);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    rerender(<ConfirmDialog {...props} isOpen />);
    expect(await screen.findByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Drop volume' })).toBeDisabled();
  });

  it('confirms with Enter from the phrase field, but only once the phrase matches', async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    const openChange = vi.fn();
    render(<ConfirmDialog title="Drop volume?" confirmText={phrase} onConfirm={confirm} isOpen onOpenChange={openChange} />);
    const field = await screen.findByRole('textbox');
    await user.type(field, 'postgres{Enter}');
    expect(confirm).not.toHaveBeenCalled();
    await user.type(field, '-data{Enter}');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(openChange).toHaveBeenCalledWith(false);
  });

  it('stays open and pending while an async confirmation runs, and stays open if it fails', async () => {
    const user = userEvent.setup();
    const openChange = vi.fn();
    let settle: { resolve: () => void; reject: (reason: Error) => void } | undefined;
    const confirm = vi.fn(() => new Promise<void>((resolve, reject) => { settle = { resolve, reject }; }));
    render(<ConfirmDialog title="Restart?" confirmLabel="Restart" onConfirm={confirm} isOpen onOpenChange={openChange} />);
    const button = await screen.findByRole('button', { name: 'Restart' });
    await user.click(button);
    await user.click(button);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(openChange).not.toHaveBeenCalled();
    settle?.reject(new Error('503'));
    await waitFor(() => expect(button).not.toHaveAttribute('aria-disabled', 'true'));
    expect(openChange).not.toHaveBeenCalled();
    await user.click(button);
    expect(confirm).toHaveBeenCalledTimes(2);
    settle?.resolve();
    await waitFor(() => expect(openChange).toHaveBeenCalledWith(false));
  });

  it('lets the warning heading be worded for the action', async () => {
    render(<ConfirmDialog title="Restart?" warning="Requests in flight are dropped." warningTitle="Brief downtime" destructive={false} isOpen />);
    expect(await screen.findByText('Brief downtime')).toBeInTheDocument();
    expect(screen.queryByText('This cannot be undone')).toBeNull();
  });

  /** Confirmations settled by the test, in the order they were asked for. */
  function deferred() {
    const calls: { resolve: () => void; reject: (reason: Error) => void }[] = [];
    const onConfirm = vi.fn(() => new Promise<void>((resolve, reject) => { calls.push({ resolve, reject }); }));
    return { calls, onConfirm };
  }

  it.each(['resolve', 'reject'] as const)('does not let a cancelled confirmation that settles late (%s) touch the next one', async (settle) => {
    const user = userEvent.setup();
    const { calls, onConfirm } = deferred();
    function Example() {
      const [target, setTarget] = useState<string | null>(null);
      return (
        <>
          {['alpha', 'beta'].map((name) => <button key={name} onClick={() => setTarget(name)}>Delete {name}</button>)}
          <ConfirmDialog isOpen={target != null} onOpenChange={(open) => { if (!open) setTarget(null); }} title={`Delete ${target}?`} confirmLabel="Delete" onConfirm={onConfirm} />
        </>
      );
    }
    render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Delete alpha' }));
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

    await user.click(screen.getByRole('button', { name: 'Delete beta' }));
    const button = await screen.findByRole('button', { name: 'Delete' });
    expect(button).not.toHaveAttribute('aria-disabled', 'true');
    await user.click(button);
    expect(onConfirm).toHaveBeenCalledTimes(2);

    await act(async () => { calls[0][settle](new Error('late')); });
    expect(screen.getByRole('alertdialog', { name: 'Delete beta?' })).toBeInTheDocument();
    // Still waiting for its own confirmation, and closed by that one.
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await act(async () => { calls[1].resolve(); });
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });

  it('does the same when it opens from a trigger', async () => {
    const user = userEvent.setup();
    const { calls, onConfirm } = deferred();
    render(<ConfirmDialog trigger={<Button>Restart…</Button>} title="Restart?" confirmLabel="Restart" onConfirm={onConfirm} />);
    await user.click(screen.getByRole('button', { name: 'Restart…' }));
    await user.click(await screen.findByRole('button', { name: 'Restart' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Restart…' }));
    await screen.findByRole('alertdialog');
    await act(async () => { calls[0].resolve(); });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('does not report closing once it has been unmounted', async () => {
    const user = userEvent.setup();
    const { calls, onConfirm } = deferred();
    const onOpenChange = vi.fn();
    const view = render(<ConfirmDialog isOpen onOpenChange={onOpenChange} title="Delete alpha?" confirmLabel="Delete" onConfirm={onConfirm} />);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    view.unmount();
    await act(async () => { calls[0].resolve(); });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('stays pending when the parent keeps it open while the action runs', async () => {
    const user = userEvent.setup();
    const { calls, onConfirm } = deferred();
    // A parent that does not allow leaving halfway: it ignores the request to close.
    render(<ConfirmDialog isOpen title="Migrate?" confirmText="go" confirmLabel="Migrate" onConfirm={onConfirm} />);
    await user.type(await screen.findByRole('textbox'), 'go');
    const button = screen.getByRole('button', { name: 'Migrate' });
    await user.click(button);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('textbox')).toHaveValue('go');
    await user.click(button);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => { calls[0].resolve(); });
  });
});
