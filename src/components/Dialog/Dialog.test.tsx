import { StrictMode, createRef, useEffect, useRef, useState } from 'react';
import { act, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandMenu } from '../../app/CommandMenu';
import { Button } from '../Button/Button';
import { ComboBox } from '../ComboBox/ComboBox';
import { Menu, MenuItem } from '../Menu/Menu';
import { Modal } from '../Modal/Modal';
import { Popover } from '../Popover/Popover';
import { DhaakonProvider } from '../Provider/DhaakonProvider';
import { Select, SelectItem } from '../Select/Select';
import { Tooltip } from '../Tooltip/Tooltip';
import { Dialog } from './Dialog';

// Like the browser: opening moves focus to the control marked `autofocus`, else to the first one.
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.open = true;
  (this.querySelector<HTMLElement>('[autofocus]') ?? this.querySelector<HTMLElement>('button, input'))?.focus();
});
// Like the browser: closing queues a `close` event rather than firing it in place.
const close = vi.fn(function (this: HTMLDialogElement) {
  this.open = false;
  queueMicrotask(() => this.dispatchEvent(new Event('close')));
});

beforeEach(() => {
  // Native modality and focus restoration are verified in Chrome, not simulated by jsdom.
  showModal.mockClear();
  close.mockClear();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: showModal });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: close });
});

describe('Dialog labels', () => {
  it('associates independent titles and descriptions without duplicate ids', () => {
    render(<><Dialog isOpen onOpenChange={() => {}} title="First run" description="First description" /><Dialog isOpen onOpenChange={() => {}} title="Second run" description="Second description" /></>);
    expect(screen.getByRole('dialog', { name: 'First run' })).toHaveAccessibleDescription('First description');
    expect(screen.getByRole('dialog', { name: 'Second run' })).toHaveAccessibleDescription('Second description');
    const ids = Array.from(document.querySelectorAll('[id]')).map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders description-only native dialogs with a supplied accessible name', () => {
    render(<Dialog isOpen onOpenChange={() => {}} hideClose aria-label="Run" description="Queued experiment" />);
    expect(screen.getByRole('dialog', { name: 'Run' })).toHaveAccessibleDescription('Queued experiment');
  });

  it('renders description-only React Aria modals with a supplied accessible name', async () => {
    render(<Modal isOpen hideClose aria-label="Run" description="Queued experiment" />);
    expect(await screen.findByRole('dialog', { name: 'Run' })).toHaveAccessibleDescription('Queued experiment');
  });
});

describe('Dialog open state', () => {
  it('opens and closes the native dialog with isOpen', () => {
    const { rerender } = render(<Dialog isOpen={false} onOpenChange={() => {}} title="Run" />);
    expect(showModal).not.toHaveBeenCalled();
    rerender(<Dialog isOpen onOpenChange={() => {}} title="Run" />);
    expect(showModal).toHaveBeenCalledTimes(1);
    rerender(<Dialog isOpen={false} onOpenChange={() => {}} title="Run" />);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('asks to close from the close button, a footer callback and Escape, in the words it was given', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Dialog isOpen onOpenChange={onOpenChange} title="Run" closeLabel="Fermer" footer={(done) => <button onClick={done}>Done</button>}>
        Body
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Run' });
    await user.click(within(dialog).getByRole('button', { name: 'Fermer' }));
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));
    // Escape reaches a native dialog as a cancellable `cancel` event.
    const cancel = createEvent('cancel', dialog, { cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(onOpenChange.mock.calls).toEqual([[false], [false], [false]]);
    // Controlled: nothing closes until the parent says so.
    expect(close).not.toHaveBeenCalled();
  });

  it('reopens when the browser closed it but the parent kept it open', () => {
    const onOpenChange = vi.fn();
    render(<Dialog isOpen onOpenChange={onOpenChange} title="Unsaved changes" />);
    const dialog = screen.getByRole<HTMLDialogElement>('dialog');
    expect(showModal).toHaveBeenCalledTimes(1);
    // A second Escape closes a dialog without asking.
    dialog.open = false;
    fireEvent(dialog, new Event('close'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(showModal).toHaveBeenCalledTimes(2);
    expect(dialog.open).toBe(true);
  });

  it('closes the native dialog before it is unmounted, so the browser can return focus', () => {
    function Conditional() {
      const [show, setShow] = useState(true);
      return show ? <Dialog isOpen onOpenChange={() => setShow(false)} title="Run" footer={(done) => <button onClick={done}>Done</button>} /> : null;
    }
    render(<Conditional />);
    const dialog = screen.getByRole('dialog');
    close.mockImplementationOnce(function (this: HTMLDialogElement) {
      expect(this.isConnected).toBe(true);
      this.open = false;
    });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(dialog.isConnected).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('survives StrictMode when it is mounted already open', async () => {
    const onOpenChange = vi.fn();
    render(<StrictMode><Dialog isOpen onOpenChange={onOpenChange} title="Run" /></StrictMode>);
    // StrictMode's extra unmount closes the dialog and the remount reopens it;
    // the close event from that round trip arrives afterwards.
    await act(async () => { await Promise.resolve(); });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole<HTMLDialogElement>('dialog').open).toBe(true);
  });
});

describe('Dialog outside press', () => {
  function setup(props: { isDismissable?: boolean } = {}) {
    const onOpenChange = vi.fn();
    render(<Dialog isOpen onOpenChange={onOpenChange} title="Run" {...props}><input aria-label="Role" defaultValue="designer" /></Dialog>);
    const dialog = screen.getByRole('dialog');
    // jsdom has no layout: give the dialog a box so "outside" means something.
    dialog.getBoundingClientRect = () => ({ left: 100, top: 100, right: 500, bottom: 400, width: 400, height: 300, x: 100, y: 100, toJSON() {} });
    return { dialog, onOpenChange };
  }
  const backdrop = { clientX: 20, clientY: 20 };

  it('closes when a press starts and ends on the backdrop', () => {
    const { dialog, onOpenChange } = setup();
    fireEvent.pointerDown(dialog, backdrop);
    fireEvent.click(dialog, backdrop);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('stays open when a press that began inside is released over the backdrop', () => {
    const { dialog, onOpenChange } = setup();
    // Dragging to select text in a field and letting go outside the dialog:
    // the click lands on the dialog element, at backdrop coordinates.
    fireEvent.pointerDown(screen.getByRole('textbox', { name: 'Role' }), { clientX: 200, clientY: 200 });
    fireEvent.click(dialog, backdrop);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('stays open on the backdrop when it is not dismissable', () => {
    const { dialog, onOpenChange } = setup({ isDismissable: false });
    fireEvent.pointerDown(dialog, backdrop);
    fireEvent.click(dialog, backdrop);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('Dialog as a host', () => {
  it('renders overlays opened inside it into the dialog, not behind the top layer', async () => {
    const user = userEvent.setup();
    render(
      <Dialog isOpen onOpenChange={() => {}} title="Spawn agent">
        <Select label="Region"><SelectItem id="a">Alpha</SelectItem><SelectItem id="b">Beta</SelectItem></Select>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Spawn agent' });
    await user.click(within(dialog).getByRole('button', { name: /Region/ }));
    const listbox = await screen.findByRole('listbox');
    expect(dialog.contains(listbox)).toBe(true);
    await user.click(within(listbox).getByRole('option', { name: 'Beta' }));
    expect(within(dialog).getByRole('button', { name: /Region/ })).toHaveTextContent('Beta');
  });

  it('can be an alert dialog', () => {
    render(<Dialog isOpen onOpenChange={() => {}} role="alertdialog" title="Delete the team?" description="This cannot be undone." />);
    expect(screen.getByRole('alertdialog', { name: 'Delete the team?' })).toHaveAccessibleDescription('This cannot be undone.');
  });

  it('forwards its ref and DOM attributes to the dialog element', () => {
    const ref = createRef<HTMLDialogElement>();
    render(<Dialog ref={ref} isOpen onOpenChange={() => {}} title="Run" id="run-dialog" data-testid="run" style={{ maxWidth: 800 }} />);
    expect(ref.current).toBe(screen.getByTestId('run'));
    expect(ref.current).toHaveAttribute('id', 'run-dialog');
    expect(ref.current).toHaveStyle({ maxWidth: '800px' });
  });
});

describe('Dialog and what is inside it', () => {
  /** What the browser does with Escape: it closes the dialog unless a listener prevented the key. */
  function pressEscape(target: Element) {
    const event = createEvent.keyDown(target, { key: 'Escape', code: 'Escape' });
    fireEvent(target, event);
    fireEvent.keyUp(target, { key: 'Escape', code: 'Escape' });
    return event.defaultPrevented ? 'kept' : 'closes';
  }

  it('is not closed by a dialog nested in it', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <Dialog isOpen onOpenChange={outer} title="Outer">
        <Dialog isOpen onOpenChange={inner} title="Inner" />
      </Dialog>,
    );
    const nested = screen.getByRole('dialog', { name: 'Inner', hidden: true });
    // Neither event bubbles in the browser. React hands both to the outer dialog regardless.
    fireEvent(nested, new Event('cancel', { cancelable: true }));
    expect(inner.mock.calls).toEqual([[false]]);
    expect(outer).not.toHaveBeenCalled();
    fireEvent(nested, new Event('close'));
    expect(outer).not.toHaveBeenCalled();
  });

  it('is not closed by dismissing a file picker opened from it', () => {
    const onOpenChange = vi.fn();
    render(<Dialog isOpen onOpenChange={onOpenChange} title="Upload"><input type="file" aria-label="Report" /></Dialog>);
    // Browsers fire a bubbling `cancel` on the input when its picker is dismissed.
    fireEvent(screen.getByLabelText('Report'), new Event('cancel', { bubbles: true }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('leaves Escape to an open combo box list first', async () => {
    const user = userEvent.setup();
    render(
      <Dialog isOpen onOpenChange={() => {}} title="Form">
        <ComboBox label="Region"><SelectItem id="a">Alpha</SelectItem></ComboBox>
      </Dialog>,
    );
    const input = screen.getByRole('combobox', { name: 'Region' });
    await user.type(input, 'a');
    await screen.findByRole('listbox');
    expect(pressEscape(input)).toBe('kept');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    expect(pressEscape(input)).toBe('closes');
  });

  it('leaves Escape to a tooltip first, but not for good to one that its owner keeps open', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Dialog isOpen onOpenChange={() => {}} title="Form" hideClose><Tooltip content="Hint" delay={0}><Button>Run</Button></Tooltip></Dialog>,
    );
    act(() => screen.getByRole('button', { name: 'Run' }).blur());
    await user.tab();
    await screen.findByRole('tooltip');
    expect(pressEscape(screen.getByRole('button', { name: 'Run' }))).toBe('kept');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(pressEscape(screen.getByRole('button', { name: 'Run' }))).toBe('closes');

    rerender(
      <Dialog isOpen onOpenChange={() => {}} title="Form" hideClose><Tooltip isOpen content="Always here"><Button>Pinned</Button></Tooltip></Dialog>,
    );
    await screen.findByRole('tooltip');
    expect(pressEscape(screen.getByRole('button', { name: 'Pinned' }))).toBe('kept');
    expect(pressEscape(screen.getByRole('button', { name: 'Pinned' }))).toBe('closes');
  });

  it('does not close under an overlay that declines Escape', async () => {
    const user = userEvent.setup();
    render(
      <Dialog isOpen onOpenChange={() => {}} title="Form">
        <Popover trigger={<Button>Filters</Button>} aria-label="Filters" isKeyboardDismissDisabled><input aria-label="Name" /></Popover>
      </Dialog>,
    );
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    expect(pressEscape(await screen.findByRole('textbox', { name: 'Name' }))).toBe('kept');
  });

  it('keeps Escape from closing a Modal around it', () => {
    const modal = vi.fn();
    render(
      <Modal isOpen onOpenChange={modal} title="Edit service">
        <Dialog isOpen onOpenChange={() => {}} title="Delete it?" />
      </Modal>,
    );
    expect(pressEscape(within(screen.getByRole('dialog', { name: 'Delete it?', hidden: true })).getByRole('button', { hidden: true }))).toBe('closes');
    expect(modal).not.toHaveBeenCalled();
  });

  it('gives a provider nested in it a portal host inside the dialog', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DhaakonProvider>
        <Dialog isOpen onOpenChange={() => {}} title="Form">
          <DhaakonProvider theme="dark">
            <Select label="Region" onChange={onChange}><SelectItem id="a">Alpha</SelectItem></Select>
          </DhaakonProvider>
        </Dialog>
      </DhaakonProvider>,
    );
    await user.click(screen.getByRole('button', { name: /Region/ }));
    const listbox = await screen.findByRole('listbox');
    expect(screen.getByRole('dialog', { name: 'Form', hidden: true }).contains(listbox)).toBe(true);
    // The provider's list is the dialog's to answer Escape for as well.
    await user.click(within(listbox).getByRole('option', { name: 'Alpha' }));
    expect(onChange).toHaveBeenCalledWith('a');
  });
});

describe('Dialog content and focus', () => {
  function Example({ children }: { children: (open: () => void) => React.ReactNode }) {
    const [isOpen, setOpen] = useState(false);
    return (
      <>
        {children(() => setOpen(true))}
        <Dialog isOpen={isOpen} onOpenChange={setOpen} title="Rename">
          <input aria-label="Name" defaultValue="brain" autoFocus />
        </Dialog>
      </>
    );
  }

  it('mounts its content for each opening, so a cancelled edit does not come back', async () => {
    const user = userEvent.setup();
    render(<Example>{(open) => <button onClick={open}>Open</button>}</Example>);
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.clear(screen.getByRole('textbox', { name: 'Name' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('brain');
  });

  it('leaves focus where autoFocus put it, without blurring the field on the way', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    function Form() {
      const [isOpen, setOpen] = useState(false);
      return <><button onClick={() => setOpen(true)}>Open</button><Dialog isOpen={isOpen} onOpenChange={setOpen} title="Rename"><input aria-label="Name" autoFocus onBlur={onBlur} /></Dialog></>;
    }
    render(<Form />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    expect(onBlur).not.toHaveBeenCalled();
    // Only borrowed for `showModal()`; the attribute is not left behind.
    expect(screen.getByRole('textbox', { name: 'Name' })).not.toHaveAttribute('autofocus');
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-opening');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('can be told where to put focus by an effect of its parent', async () => {
    const user = userEvent.setup();
    function Form() {
      const [isOpen, setOpen] = useState(false);
      const field = useRef<HTMLInputElement>(null);
      useEffect(() => { if (isOpen) field.current?.focus(); }, [isOpen]);
      return <><button onClick={() => setOpen(true)}>Open</button><Dialog isOpen={isOpen} onOpenChange={setOpen} title="Rename"><input aria-label="Name" /><input aria-label="Host" ref={field} /></Dialog></>;
    }
    render(<Form />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('textbox', { name: 'Host' })).toHaveFocus();
  });

  it('keeps autoFocus through the extra mount of StrictMode', async () => {
    const user = userEvent.setup();
    function Conditional() {
      const [show, setShow] = useState(false);
      return <><button onClick={() => setShow(true)}>Open</button>{show && <Dialog isOpen onOpenChange={setShow} title="Rename"><input aria-label="Name" autoFocus /></Dialog>}</>;
    }
    render(<StrictMode><Conditional /></StrictMode>);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('returns focus to the menu button when it was opened from a menu', async () => {
    const user = userEvent.setup();
    render(<Example>{(open) => <Menu trigger={<Button>Actions</Button>}><MenuItem id="rename" onAction={open}>Rename…</MenuItem></Menu>}</Example>);
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename…' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus());
  });

  it('returns focus to where the command menu was opened from', async () => {
    const user = userEvent.setup();
    function Palette({ open }: { open: () => void }) {
      const [isOpen, setOpen] = useState(false);
      return <><button onClick={() => setOpen(true)}>Commands</button><CommandMenu isOpen={isOpen} onOpenChange={setOpen} commands={[{ id: 'rename', label: 'Rename…', onAction: open }]} /></>;
    }
    render(<Example>{(open) => <Palette open={open} />}</Example>);
    await user.click(screen.getByRole('button', { name: 'Commands' }));
    await user.click(await screen.findByRole('option', { name: 'Rename…' }));
    await user.click(await screen.findByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Commands' })).toHaveFocus());
  });
});
