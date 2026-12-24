import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';
import { TreeView, type TreeNode } from './TreeView';

const nodes = [{ id: 'src', label: 'Source', children: [{ id: 'button', label: 'Button' }, { id: 'input', label: 'Input' }] }, { id: 'docs', label: 'Documentation' }];
const active = (tree: HTMLElement) => document.getElementById(tree.getAttribute('aria-activedescendant')!);

describe('TreeView', () => {
  it('exposes every keyboard move through aria-activedescendant and tree metadata', async () => {
    const user = userEvent.setup();
    const select = vi.fn();
    render(<TreeView nodes={nodes} label="Files" onSelect={select} />);
    const tree = screen.getByRole('tree', { name: 'Files' });
    await user.tab();
    expect(tree).toHaveFocus();
    expect(active(tree)).toHaveTextContent('Source');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(active(tree)).toHaveTextContent('Button');
    expect(active(tree)).toHaveAttribute('aria-level', '2');
    expect(active(tree)).toHaveAttribute('aria-posinset', '1');
    expect(active(tree)).toHaveAttribute('aria-setsize', '2');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(select).toHaveBeenCalledWith('input');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(active(tree)).toHaveTextContent('Source');
    expect(active(tree)).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{End}');
    expect(active(tree)).toHaveTextContent('Documentation');
    await user.keyboard('{Home}');
    expect(active(tree)).toHaveTextContent('Source');
  });

  it('supports typeahead, custom key handlers and a removed active row', async () => {
    const user = userEvent.setup();
    const keydown = vi.fn();
    const { rerender } = render(<TreeView nodes={nodes} label="Files" onKeyDown={keydown} />);
    const tree = screen.getByRole('tree');
    await user.tab();
    await user.keyboard('d');
    expect(active(tree)).toHaveTextContent('Documentation');
    expect(keydown).toHaveBeenCalled();
    rerender(<TreeView nodes={[nodes[0]]} label="Files" />);
    expect(active(tree)).toHaveTextContent('Source');
  });

  it('uses distinct DOM ids for independent trees', () => {
    render(<><TreeView nodes={nodes} label="First" /><TreeView nodes={nodes} label="Second" /></>);
    const ids = screen.getAllByRole('treeitem').map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('tracks selection itself when selectedId is omitted, and stays controlled when it is given', async () => {
    const user = userEvent.setup();
    const select = vi.fn();
    const { rerender } = render(<TreeView nodes={nodes} label="Files" defaultSelectedId="docs" onSelect={select} />);
    expect(screen.getByRole('treeitem', { name: 'Documentation' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('treeitem', { name: 'Source' }));
    expect(select).toHaveBeenCalledWith('src');
    expect(screen.getByRole('treeitem', { name: 'Source' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('treeitem', { name: 'Documentation' })).toHaveAttribute('aria-selected', 'false');
    rerender(<TreeView nodes={nodes} label="Files" selectedId={null} onSelect={select} />);
    await user.click(screen.getByRole('treeitem', { name: 'Documentation' }));
    expect(screen.queryByRole('treeitem', { selected: true })).toBeNull();
  });

  it('supports controlled expansion and reports every change', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(<TreeView nodes={nodes} label="Files" expandedIds={[]} onExpandedChange={change} />);
    await user.click(screen.getByRole('treeitem', { name: 'Source' }));
    expect(change).toHaveBeenCalledWith(['src']);
    // The parent has not accepted the change yet, so nothing opens.
    expect(screen.getByRole('treeitem', { name: 'Source' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('treeitem', { name: 'Button' })).toBeNull();
    rerender(<TreeView nodes={nodes} label="Files" expandedIds={['src']} onExpandedChange={change} />);
    expect(screen.getByRole('treeitem', { name: 'Button' })).toBeInTheDocument();
    // The click left focus on the tree with "Source" active.
    await user.keyboard('{ArrowLeft}');
    expect(change).toHaveBeenLastCalledWith([]);
  });

  it('mirrors the horizontal arrow keys in right-to-left locales', async () => {
    const user = userEvent.setup();
    render(<I18nProvider locale="ar-AE"><TreeView nodes={nodes} label="Files" /></I18nProvider>);
    const tree = screen.getByRole('tree');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(active(tree)).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{ArrowLeft}');
    expect(active(tree)).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(active(tree)).toHaveTextContent('Button');
    await user.keyboard('{ArrowRight}');
    expect(active(tree)).toHaveTextContent('Source');
  });

  it('leaves key combinations to the browser, such as Alt+← for the previous page', () => {
    const onExpandedChange = vi.fn();
    render(<TreeView label="Files" nodes={[{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }, { id: 'c', label: 'C' }]} defaultExpandedIds={['a']} onExpandedChange={onExpandedChange} />);
    const tree = screen.getByRole('tree');
    const active = tree.getAttribute('aria-activedescendant');
    for (const combination of [{ key: 'ArrowLeft', altKey: true }, { key: 'ArrowLeft', metaKey: true }, { key: 'End', ctrlKey: true }, { key: 'c', ctrlKey: true }]) {
      expect(fireEvent.keyDown(tree, combination)).toBe(true);
    }
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(tree).toHaveAttribute('aria-activedescendant', active);
  });

  it('forwards its ref and keeps consumer attributes on the tree', () => {
    const ref = createRef<HTMLUListElement>();
    render(<TreeView ref={ref} nodes={nodes} label="Files" data-testid="files" className="mine" style={{ maxHeight: 200 }} />);
    expect(ref.current).toBe(screen.getByRole('tree'));
    expect(screen.getByTestId('files')).toHaveClass('dhk-tree', 'mine');
    expect(ref.current?.style.maxHeight).toBe('200px');
  });

  it('re-renders only the rows that changed when the active row moves', async () => {
    const user = userEvent.setup();
    let reads = 0;
    const big: TreeNode[] = Array.from({ length: 400 }, (_, index) => {
      const node = { id: `n${index}` } as TreeNode;
      // Reading the label is what rendering a row does; count it.
      Object.defineProperty(node, 'label', { enumerable: true, get() { reads += 1; return `Node ${index}`; } });
      return node;
    });
    render(<TreeView nodes={big} label="Big" />);
    await user.tab();
    reads = 0;
    await user.keyboard('{ArrowDown}');
    expect(active(screen.getByRole('tree'))).toHaveTextContent('Node 1');
    expect(reads).toBeLessThanOrEqual(8);
  });
});
