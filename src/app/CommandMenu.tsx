'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Autocomplete,
  Input as AriaInput,
  SearchField as AriaSearchField,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Header,
  Modal,
  ModalOverlay,
  Dialog,
  Text,
  useFilter,
} from 'react-aria-components';
import { cn } from '../lib/cn';
import { useTrailRef } from '../lib/focusTrail';
import { SearchIcon } from '../lib/icons';

export interface Command {
  /** Unique within the menu. */
  id: string;
  label: string;
  /** Grouping heading — "Navigate", "Actions". */
  group?: string;
  icon?: ReactNode;
  /** Displayed shortcut, e.g. `G then D`. Not bound for you. */
  shortcut?: string;
  /** Shown but not runnable. */
  isDisabled?: boolean;
  onAction?: () => void;
}

export interface CommandMenuProps {
  commands: readonly Command[];
  /** Controlled open state. Omit to let the ⌘K/Ctrl-K binding own it. */
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Bind ⌘K / Ctrl-K to toggle. Default true. When several menus are mounted
   * the key closes whichever is open, otherwise opens the one mounted last;
   * pass `false` to the others to choose.
   */
  hotkey?: boolean;
  /** Accessible name of the dialog. Default "Command menu". */
  label?: string;
  /** Accessible name of the search field. Default "Search commands". */
  searchLabel?: string;
  placeholder?: string;
  emptyText?: ReactNode;
  /** Replaces the key hints under the list; `null` removes them. */
  hints?: ReactNode;
  className?: string;
}

interface HotkeyTarget {
  isOpen: () => boolean;
  toggle: () => void;
}

// One listener for every mounted menu. Each instance listening for itself made the
// outcome depend on listener order: a second ⌘K could open another menu on top of
// the first instead of closing it.
const hotkeyTargets: HotkeyTarget[] = [];

function onHotkey(event: KeyboardEvent) {
  // Autofill and some IMEs dispatch keydown without a `key`.
  if (event.defaultPrevented || event.repeat || event.isComposing || typeof event.key !== 'string') return;
  // Exactly Ctrl/⌘+K: with Shift or Alt it is somebody else's shortcut.
  if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
  const target = [...hotkeyTargets].reverse().find((entry) => entry.isOpen()) ?? hotkeyTargets[hotkeyTargets.length - 1];
  if (!target) return;
  event.preventDefault();
  target.toggle();
}

/**
 * A ⌘K palette: type to filter, arrows to move, Enter to run.
 *
 * Filtering uses React Aria's locale-aware `useFilter` rather than
 * `String.includes`, so accents and case fold the way the user's language
 * expects.
 */
export function CommandMenu({
  commands,
  isOpen,
  onOpenChange,
  hotkey = true,
  label = 'Command menu',
  searchLabel = 'Search commands',
  placeholder = 'Search commands…',
  emptyText = 'No matching command',
  hints,
  className,
}: CommandMenuProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isOpen ?? internalOpen;

  const setOpen = useCallback((v: boolean) => {
    if (isOpen === undefined) setInternalOpen(v);
    onOpenChange?.(v);
  }, [isOpen, onOpenChange]);

  // The shared listener reads the latest state and callback through this ref.
  const latest = useRef({ open, setOpen });
  useEffect(() => {
    latest.current = { open, setOpen };
  });
  useEffect(() => {
    if (!hotkey) return;
    const target: HotkeyTarget = {
      isOpen: () => latest.current.open,
      toggle: () => latest.current.setOpen(!latest.current.open),
    };
    hotkeyTargets.push(target);
    if (hotkeyTargets.length === 1) window.addEventListener('keydown', onHotkey);
    return () => {
      hotkeyTargets.splice(hotkeyTargets.indexOf(target), 1);
      if (hotkeyTargets.length === 0) window.removeEventListener('keydown', onHotkey);
    };
  }, [hotkey]);

  const { contains } = useFilter({ sensitivity: 'base' });
  // A command that opens a Dialog: closing that returns to where the palette was called from.
  const trailRef = useTrailRef(open);

  const groups = useMemo(() => {
    const by = new Map<string, Command[]>();
    for (const c of commands) {
      const k = c.group ?? '';
      if (!by.has(k)) by.set(k, []);
      by.get(k)!.push(c);
    }
    return [...by.entries()];
  }, [commands]);

  return (
    <ModalOverlay
      isOpen={open}
      onOpenChange={setOpen}
      isDismissable
      className="dhk-modal-overlay"
      style={{ alignItems: 'flex-start', paddingTop: '12vh' }}
    >
      <Modal className={cn('dhk-modal dhk-command', className)}>
        <Dialog ref={trailRef} aria-label={label} style={{ outline: 'none', display: 'contents' }}>
          <Autocomplete filter={contains}>
            <AriaSearchField className="dhk-command__search" aria-label={searchLabel}>
              <SearchIcon className="dhk-command__icon" />
              <AriaInput autoFocus placeholder={placeholder} />
            </AriaSearchField>
            <ListBox
              className="dhk-command__list"
              aria-label={label}
              renderEmptyState={() => <div className="dhk-listbox__empty">{emptyText}</div>}
            >
              {groups.map(([group, items]) => (
                <ListBoxSection key={`group:${group}`} aria-label={group || label}>
                  {group && <Header className="dhk-menu__section-label">{group}</Header>}
                  {items.map((c) => (
                    <ListBoxItem
                      key={c.id}
                      id={c.id}
                      textValue={c.label}
                      isDisabled={c.isDisabled}
                      className="dhk-command__item"
                      onAction={() => {
                        c.onAction?.();
                        setOpen(false);
                      }}
                    >
                      {c.icon != null && <span className="dhk-menu__item-icon" aria-hidden>{c.icon}</span>}
                      {/* Slots name the option by its label and describe it by its shortcut, instead of running them together. */}
                      <Text slot="label">{c.label}</Text>
                      {c.shortcut && <Text slot="description" elementType="kbd" className="dhk-command__shortcut">{c.shortcut}</Text>}
                    </ListBoxItem>
                  ))}
                </ListBoxSection>
              ))}
            </ListBox>
          </Autocomplete>
          {hints !== null && (
            <div className="dhk-command__foot">
              {hints ?? (
                <>
                  <span>↑↓ navigate</span>
                  <span>↵ run</span>
                  <span>esc close</span>
                </>
              )}
            </div>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
