import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { Menu, MenuGroup, MenuItem, MenuSeparator, SubMenu } from './Menu';

describe('Menu', () => {
  it('opens from its trigger, runs an action and returns focus', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <Menu trigger={<Button>Actions</Button>} onAction={onAction}>
        <MenuGroup label="Container">
          <MenuItem id="restart">Restart</MenuItem>
          <MenuItem id="logs">View logs</MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem id="remove" danger>Remove</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    const menu = screen.getByRole('menu', { name: 'Actions' });
    expect(within(menu).getByRole('group', { name: 'Container' })).toBeInTheDocument();
    await user.click(within(menu).getByRole('menuitem', { name: 'View logs' }));
    expect(onAction.mock.calls.map(([key]) => key)).toEqual(['logs']);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('draws a check beside selected items and nothing beside the rest', async () => {
    const user = userEvent.setup();
    render(
      <Menu trigger={<Button>View</Button>} selectionMode="multiple" defaultSelectedKeys={['wrap']}>
        <MenuItem id="wrap">Word wrap</MenuItem>
        <MenuItem id="minimap">Minimap</MenuItem>
      </Menu>,
    );
    await user.click(screen.getByRole('button', { name: 'View' }));
    const wrap = screen.getByRole('menuitemcheckbox', { name: 'Word wrap' });
    const minimap = screen.getByRole('menuitemcheckbox', { name: 'Minimap' });
    expect(wrap).toBeChecked();
    expect(wrap.querySelector('.dhk-menu__item-check svg')).not.toBeNull();
    expect(minimap.querySelector('.dhk-menu__item-check')).not.toBeNull();
    expect(minimap.querySelector('.dhk-menu__item-check svg')).toBeNull();
    await user.click(minimap);
    expect(minimap.querySelector('.dhk-menu__item-check svg')).not.toBeNull();
  });

  it('marks a submenu trigger with a chevron and opens it from the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <Menu trigger={<Button>Actions</Button>}>
        <MenuItem id="rename">Rename</MenuItem>
        <SubMenu trigger={<MenuItem id="move">Move to…</MenuItem>}>
          <MenuItem id="archive">Archive</MenuItem>
        </SubMenu>
      </Menu>,
    );
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const move = screen.getByRole('menuitem', { name: 'Move to…' });
    expect(move).toHaveAttribute('aria-haspopup', 'menu');
    expect(move.querySelector('.dhk-menu__item-chevron')).not.toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Rename' }).querySelector('.dhk-menu__item-chevron')).toBeNull();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
    expect(await screen.findByRole('menuitem', { name: 'Archive' })).toHaveFocus();
  });

  it('renders a labelled group from data', async () => {
    const user = userEvent.setup();
    const items = [{ id: 'eu', name: 'Europe' }, { id: 'us', name: 'United States' }];
    render(
      <Menu trigger={<Button>Region</Button>}>
        <MenuGroup label="Regions" items={items}>
          {(item) => <MenuItem>{item.name}</MenuItem>}
        </MenuGroup>
      </Menu>,
    );
    await user.click(screen.getByRole('button', { name: 'Region' }));
    const group = screen.getByRole('group', { name: 'Regions' });
    expect(within(group).getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Europe', 'United States']);
  });

  it('takes open state the way its sibling overlays do', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <Menu trigger={<Button>Actions</Button>} isOpen={open} onOpenChange={(next) => { onOpenChange(next); setOpen(next); }}>
          <MenuItem id="rename">Rename</MenuItem>
        </Menu>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});

describe('Menu and listbox styles', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/controls.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  /** Declarations of every rule whose selector list names `selector`, outside media queries or in them. */
  const declarations = (selector: string) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selectors]) => selectors.split(',').some((entry) => entry.trim() === selector))
      .map(([, , body]) => body)
      .join('\n');

  it.each(['.dhk-menu__item', '.dhk-listbox__item'])('%s marks the current item with more than a faint tint', (item) => {
    const current = declarations(`${item}[data-focused]`);
    // The bar the command menu uses, so the three lists read alike.
    expect(current).toMatch(/box-shadow:[^;]*var\(--dhk-accent\)/);
    // Forced colours repaint backgrounds and drop shadows: the system pair is what survives.
    expect(current).toMatch(/background:\s*Highlight/);
    expect(current).toMatch(/color:\s*HighlightText/);
  });

  it.each(['.dhk-menu__item', '.dhk-listbox__item'])('%s draws its own keyboard ring, wherever the overlay is portalled', (item) => {
    // Not left to `.dhk-root :focus-visible`: without the provider, overlays render outside `.dhk-root`.
    expect(declarations(`${item}[data-focus-visible]`)).toMatch(/outline:\s*2px solid var\(--dhk-focus\)/);
  });
});
