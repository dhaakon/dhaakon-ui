import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CommandMenu } from './CommandMenu';

describe('CommandMenu', () => {
  it('filters commands and executes the keyboard-selected action once', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    const openChange = vi.fn();
    render(<CommandMenu isOpen hotkey={false} onOpenChange={openChange} commands={[{ id: 'dashboard', label: 'Résumé dashboard', onAction: action }, { id: 'settings', label: 'Settings' }]} />);
    const search = await screen.findByRole('searchbox', { name: 'Search commands' });
    await user.type(search, 'resume');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(search).toHaveAttribute('aria-controls');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledTimes(1);
    expect(openChange).toHaveBeenCalledWith(false);
  });

  it('shows an empty state and calls the latest hotkey callback', async () => {
    const user = userEvent.setup();
    const old = vi.fn();
    const current = vi.fn();
    const { rerender } = render(<CommandMenu isOpen={false} onOpenChange={old} commands={[]} />);
    rerender(<CommandMenu isOpen={false} onOpenChange={current} commands={[]} />);
    await user.keyboard('{Control>}k{/Control}');
    expect(old).not.toHaveBeenCalled();
    expect(current).toHaveBeenCalledWith(true);
    rerender(<CommandMenu isOpen commands={[]} onOpenChange={current} />);
    expect(await screen.findByText('No matching command')).toBeInTheDocument();
  });

  it('binds exactly Ctrl/⌘+K, not the browser shortcuts that add Shift or Alt', async () => {
    const user = userEvent.setup();
    const openChange = vi.fn();
    render(<CommandMenu isOpen={false} onOpenChange={openChange} commands={[]} />);
    await user.keyboard('{Control>}{Shift>}k{/Shift}{/Control}');
    await user.keyboard('{Control>}{Alt>}k{/Alt}{/Control}');
    expect(openChange).not.toHaveBeenCalled();
    await user.keyboard('{Meta>}k{/Meta}');
    expect(openChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('opens one palette when several are mounted, and closes it again with the same key', async () => {
    const user = userEvent.setup();
    render(<><CommandMenu commands={[{ id: 'a', label: 'Alpha' }]} /><CommandMenu commands={[{ id: 'b', label: 'Beta' }]} /></>);
    await user.keyboard('{Control>}k{/Control}');
    expect(await screen.findAllByRole('dialog')).toHaveLength(1);
    await user.keyboard('{Control>}k{/Control}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('does not run or close on a disabled command, and takes translated labels', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    const openChange = vi.fn();
    render(<CommandMenu isOpen hotkey={false} onOpenChange={openChange} label="Befehle" searchLabel="Befehle durchsuchen" commands={[{ id: 'deploy', label: 'Redeploy', isDisabled: true, onAction: action }, { id: 'logs', label: 'Open logs' }]} />);
    expect(await screen.findByRole('dialog', { name: 'Befehle' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Befehle durchsuchen' })).toBeInTheDocument();
    const disabled = screen.getByRole('option', { name: /Redeploy/ });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await user.click(disabled);
    expect(action).not.toHaveBeenCalled();
    expect(openChange).not.toHaveBeenCalled();
  });

  it('names options by their label alone and renders ungrouped commands without warnings', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<CommandMenu isOpen hotkey={false} commands={[{ id: 'dash', label: 'Go to dashboard', shortcut: 'G D' }, { id: 'svc', group: 'Navigate', label: 'Go to services' }]} />);
    expect(await screen.findByRole('option', { name: 'Go to dashboard' })).toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});
