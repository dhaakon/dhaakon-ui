import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { Modal } from './Modal';

describe('Modal', () => {
  it('opens from its trigger, traps Tab inside and returns focus on Escape', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Modal trigger={<Button>Spawn agent</Button>} title="Spawn agent" description="Joins the team." footer={(close) => <Button onPress={close}>Spawn</Button>}>
          <input aria-label="Role" />
        </Modal>
        <button>Outside</button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Spawn agent' });
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Spawn agent' });
    expect(dialog).toHaveAccessibleDescription('Joins the team.');
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('closes on a press outside by default, like Dialog and Drawer', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Modal isOpen onOpenChange={onOpenChange} title="Run"><p>Body</p></Modal>);
    await screen.findByRole('dialog', { name: 'Run' });
    await user.click(document.querySelector('.dhk-modal-overlay')!);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('ignores a press outside when it is not dismissable', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Modal isOpen isDismissable={false} onOpenChange={onOpenChange} title="Run"><p>Body</p></Modal>);
    await screen.findByRole('dialog', { name: 'Run' });
    await user.click(document.querySelector('.dhk-modal-overlay')!);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('keeps controlled state with the caller and words its close button as told', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [open, setOpen] = useState(true);
      return <><Modal isOpen={open} onOpenChange={setOpen} title="Run" closeLabel="Fermer">Body</Modal><span>{open ? 'open' : 'closed'}</span></>;
    }
    render(<Controlled />);
    const dialog = await screen.findByRole('dialog', { name: 'Run' });
    await user.click(within(dialog).getByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(screen.getByText('closed')).toBeInTheDocument());
  });

  it('can be an alert dialog, for a confirmation that interrupts', async () => {
    render(<Modal isOpen role="alertdialog" title="Delete the team?" description="This cannot be undone.">Body</Modal>);
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete the team?' });
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('can be named by an element of the caller\'s own', async () => {
    render(<Modal isOpen hideClose aria-labelledby="own-title"><h2 id="own-title">Custom heading</h2></Modal>);
    expect(await screen.findByRole('dialog', { name: 'Custom heading' })).toBeInTheDocument();
  });
});
