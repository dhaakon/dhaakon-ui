'use client';

import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useLocale } from 'react-aria-components';
import { cn } from '../lib/cn';
import { ChevronRightIcon } from '../lib/icons';
import { useMergedRef } from './mergeRefs';

export interface TreeNode {
  /** Unique within the whole tree, not only among siblings. */
  id: string;
  label: ReactNode;
  /** Trailing detail — a size, a count, a status. */
  meta?: ReactNode;
  icon?: ReactNode;
  children?: readonly TreeNode[];
}

export interface TreeViewProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onSelect'> {
  nodes: readonly TreeNode[];
  label: string;
  /** Controlled set of open branches. Pair with `onExpandedChange`. */
  expandedIds?: readonly string[];
  /** Open branches on first render, when the tree owns expansion. */
  defaultExpandedIds?: readonly string[];
  /** Called with the complete next set whenever a branch opens or closes. */
  onExpandedChange?: (expandedIds: string[]) => void;
  /** Controlled selection; `null` selects nothing. Omit to let the tree track it. */
  selectedId?: string | null;
  /** Selected row on first render, when the tree owns selection. */
  defaultSelectedId?: string | null;
  onSelect?: (id: string) => void;
}

interface RowProps {
  node: TreeNode;
  domId: string;
  depth: number;
  position: number;
  size: number;
  isOpen: boolean;
  isSelected: boolean;
  isActive: boolean;
  onActivate: (id: string) => void;
}

/** Memoised so moving the active row re-renders two rows, not the whole tree. */
const Row = memo(function Row({ node, domId, depth, position, size, isOpen, isSelected, isActive, onActivate }: RowProps) {
  const hasKids = !!node.children?.length;
  return (
    <li role="none" className="dhk-tree__row">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- the tree keeps focus and points here with aria-activedescendant */}
      <div
        role="treeitem"
        id={domId}
        aria-level={depth + 1}
        aria-posinset={position}
        aria-setsize={size}
        aria-expanded={hasKids ? isOpen : undefined}
        aria-selected={isSelected}
        className="dhk-tree__item"
        style={{ ['--_depth' as string]: String(depth) }}
        data-active={isActive ? '' : undefined}
        onClick={() => onActivate(node.id)}
      >
        <span className="dhk-tree__chevron" aria-hidden>
          {hasKids ? <ChevronRightIcon /> : null}
        </span>
        {node.icon != null && <span aria-hidden>{node.icon}</span>}
        <span className="dhk-tree__label">{node.label}</span>
        {node.meta != null && <span className="dhk-tree__meta">{node.meta}</span>}
      </div>
    </li>
  );
});

interface VisibleRow {
  node: TreeNode;
  depth: number;
  parent: string | null;
  position: number;
  size: number;
}

interface ChunkProps {
  rows: VisibleRow[];
  rowId: (id: string) => string;
  expanded: ReadonlySet<string>;
  /** Null unless the row is in this chunk, so other chunks keep identical props. */
  selectedId: string | null;
  activeId: string | null;
  onActivate: (id: string) => void;
}

/** Rows are grouped so a keystroke in a tree of thousands diffs one group, not every row. */
const CHUNK = 64;
const Chunk = memo(function Chunk({ rows, rowId, expanded, selectedId, activeId, onActivate }: ChunkProps) {
  return (
    <>
      {rows.map(({ node, depth, position, size }) => (
        <Row
          key={node.id}
          node={node}
          domId={rowId(node.id)}
          depth={depth}
          position={position}
          size={size}
          isOpen={expanded.has(node.id)}
          isSelected={selectedId === node.id}
          isActive={activeId === node.id}
          onActivate={onActivate}
        />
      ))}
    </>
  );
});

/**
 * A nested, expandable tree — file paths, org hierarchies, JSON.
 *
 * Implements the WAI-ARIA tree pattern by hand: one tab stop for the whole
 * tree, then ↑↓ to move between visible rows, → to open or descend, ← to
 * close or go to the parent (mirrored in right-to-left locales). Expansion and
 * selection can each be left to the tree or controlled.
 */
export const TreeView = forwardRef<HTMLUListElement, TreeViewProps>(function TreeView(
  {
    nodes,
    label,
    expandedIds,
    defaultExpandedIds,
    onExpandedChange,
    selectedId: selectedIdProp,
    defaultSelectedId = null,
    onSelect,
    onKeyDown: userOnKeyDown,
    className,
    style,
    ...rest
  },
  forwardedRef,
) {
  const [internalExpanded, setInternalExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpandedIds));
  const expanded = useMemo(() => (expandedIds ? new Set(expandedIds) : internalExpanded), [expandedIds, internalExpanded]);
  const [internalSelected, setInternalSelected] = useState<string | null>(defaultSelectedId);
  const selectedId = selectedIdProp !== undefined ? selectedIdProp : internalSelected;
  const [focused, setFocused] = useState<string | null>(null);
  const baseId = useId();
  const { direction } = useLocale();
  const treeRef = useRef<HTMLUListElement | null>(null);
  const search = useRef({ text: '', time: 0 });
  const rowId = useCallback((id: string) => `${baseId}-item-${encodeURIComponent(id)}`, [baseId]);

  // Only rows currently on screen take part in keyboard movement.
  const visible = useMemo(() => {
    const rows: VisibleRow[] = [];
    const walk = (list: readonly TreeNode[], depth: number, parent: string | null) => {
      for (const [index, n] of list.entries()) {
        rows.push({ node: n, depth, parent, position: index + 1, size: list.length });
        if (n.children?.length && expanded.has(n.id)) walk(n.children, depth + 1, n.id);
      }
    };
    walk(nodes, 0, null);
    return rows;
  }, [nodes, expanded]);
  const indexById = useMemo(() => new Map(visible.map((row, index) => [row.node.id, index])), [visible]);
  const chunks = useMemo(() => {
    const groups: VisibleRow[][] = [];
    for (let start = 0; start < visible.length; start += CHUNK) groups.push(visible.slice(start, start + CHUNK));
    return groups;
  }, [visible]);

  const isVisible = (id: string | null | undefined): id is string => id != null && indexById.has(id);
  const activeId = isVisible(focused) ? focused : isVisible(selectedId) ? selectedId : visible[0]?.node.id ?? null;

  const chunkOf = (id: string | null | undefined) => {
    const index = id != null ? indexById.get(id) : undefined;
    return index === undefined ? -1 : Math.floor(index / CHUNK);
  };

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    if (!expandedIds) setInternalExpanded(next);
    onExpandedChange?.([...next]);
  };

  const select = (id: string) => {
    if (selectedIdProp === undefined) setInternalSelected(id);
    onSelect?.(id);
  };

  useEffect(() => {
    if (activeId && document.activeElement === treeRef.current) {
      document.getElementById(rowId(activeId))?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeId, rowId]);

  // One stable click handler for every row: the latest closure is read at call time.
  const activate = (id: string) => {
    const row = visible[indexById.get(id) ?? -1];
    if (!row) return;
    treeRef.current?.focus();
    setFocused(id);
    if (row.node.children?.length) toggle(id);
    select(id);
  };
  const latestActivate = useRef(activate);
  useEffect(() => {
    latestActivate.current = activate;
  });
  const onActivate = useCallback((id: string) => latestActivate.current(id), []);
  const setRefs = useMergedRef(treeRef, forwardedRef);

  function onKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    userOnKeyDown?.(e);
    // With a modifier these belong to the browser: Alt+← goes back, Ctrl+Home to the top.
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = activeId != null ? indexById.get(activeId) ?? -1 : -1;
    if (i < 0) return;
    const row = visible[i];
    const hasKids = !!row.node.children?.length;
    const isOpen = expanded.has(row.node.id);

    const move = (to: number) => {
      const t = visible[to];
      if (t) setFocused(t.node.id);
    };
    // "Into the branch" is the arrow pointing with the reading direction.
    const key = direction === 'rtl' ? (e.key === 'ArrowLeft' ? 'ArrowRight' : e.key === 'ArrowRight' ? 'ArrowLeft' : e.key) : e.key;

    switch (key) {
      case 'ArrowDown': e.preventDefault(); move(i + 1); break;
      case 'ArrowUp': e.preventDefault(); move(i - 1); break;
      case 'Home': e.preventDefault(); move(0); break;
      case 'End': e.preventDefault(); move(visible.length - 1); break;
      case 'ArrowRight':
        e.preventDefault();
        if (hasKids && !isOpen) toggle(row.node.id);
        else if (hasKids) move(i + 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (hasKids && isOpen) toggle(row.node.id);
        else if (row.parent) setFocused(row.parent);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (hasKids) toggle(row.node.id);
        select(row.node.id);
        break;
      default:
        if (e.key.length === 1) {
          const now = Date.now();
          const char = e.key.toLocaleLowerCase();
          const previous = now - search.current.time < 700 ? search.current.text : '';
          const query = previous === char ? char : previous + char;
          search.current = { text: query, time: now };
          for (let offset = 1; offset <= visible.length; offset++) {
            const target = visible[(i + offset) % visible.length];
            const text = document.getElementById(rowId(target.node.id))?.querySelector('.dhk-tree__label')?.textContent ?? '';
            if (text.toLocaleLowerCase().startsWith(query)) {
              e.preventDefault();
              setFocused(target.node.id);
              break;
            }
          }
        }
    }
  }

  return (
    <ul
      {...rest}
      ref={setRefs}
      role="tree"
      aria-label={label}
      tabIndex={0}
      aria-activedescendant={activeId ? rowId(activeId) : undefined}
      className={cn('dhk-tree', className)}
      onKeyDown={onKeyDown}
      style={{ listStyle: 'none', margin: 0, padding: 0, ...style }}
    >
      {chunks.map((rows, index) => (
        <Chunk
          key={index}
          rows={rows}
          rowId={rowId}
          expanded={expanded}
          selectedId={chunkOf(selectedId) === index ? selectedId ?? null : null}
          activeId={chunkOf(activeId) === index ? activeId : null}
          onActivate={onActivate}
        />
      ))}
    </ul>
  );
});
