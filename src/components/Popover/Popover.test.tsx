import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { Popover } from './Popover';

describe('Popover', () => {
  it('opens from its trigger, is a named dialog, and returns focus on Escape', async () => {
    const user = userEvent.setup();
    render(<Popover trigger={<Button>Filter</Button>} aria-label="Filters"><p>Status</p></Popover>);
    const trigger = screen.getByRole('button', { name: 'Filter' });
    await user.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveTextContent('Status');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('lets the trigger open a controlled popover', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <Popover trigger={<Button>Filter</Button>} aria-label="Filters" isOpen={open} onOpenChange={(next) => { onOpenChange(next); setOpen(next); }}>
          {(close) => <Button onPress={close}>Apply</Button>}
        </Popover>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('keeps a controlled popover closed until the parent agrees', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Popover trigger={<Button>Filter</Button>} aria-label="Filters" isOpen={false} onOpenChange={onOpenChange}><p>Status</p></Popover>);
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('marks the trigger expanded when it starts open', async () => {
    render(<Popover trigger={<Button>Filter</Button>} aria-label="Filters" defaultOpen><p>Status</p></Popover>);
    expect(await screen.findByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    // The trigger is hidden from the accessibility tree while the popover is open.
    expect(screen.getByRole('button', { name: 'Filter', hidden: true })).toHaveAttribute('aria-expanded', 'true');
  });

  it('can be named by a visible heading inside it', async () => {
    const user = userEvent.setup();
    render(<Popover trigger={<Button>Filter</Button>} aria-labelledby="filters-title"><h3 id="filters-title">Filter by status</h3></Popover>);
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    expect(screen.getByRole('dialog', { name: 'Filter by status' })).toBeInTheDocument();
  });
});
