'use client';

import { forwardRef, createContext, useContext, useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

/** True inside a `NumberedList`, so an item only claims to be a list item when it has a list. */
const InList = createContext(false);

export interface NumberedListProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** The ruled, numbered sequence — failure signals, capabilities. A list to assistive technology. */
export const NumberedList = forwardRef<HTMLDivElement, NumberedListProps>(function NumberedList({ className, children, ...rest }, ref) {
  return (
    <InList.Provider value>
      <div ref={ref} role="list" {...rest} className={cn('dhk-numlist', className)}>{children}</div>
    </InList.Provider>
  );
});

export interface NumberedItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  index: ReactNode;
  title: ReactNode;
  /** The equation aside — e.g. "Adoption ≠ impact". */
  equation?: ReactNode;
  /**
   * Show the marker on the right, as on dhaakon.com. On a collapsible item it
   * follows the state (`+` closed, `−` open) whichever you pass; on a static
   * item it is shown as given.
   */
  sign?: '+' | '−';
  /** Small accent label above the body — "Failure signal 01". */
  signal?: ReactNode;
  /** Controlled open state. Pair with `onOpenChange`. */
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Force static (non-collapsible) — renders the body always open, no button. */
  static?: boolean;
  children?: ReactNode;
}

export const NumberedItem = forwardRef<HTMLDivElement, NumberedItemProps>(function NumberedItem({
  index,
  title,
  equation,
  sign,
  signal,
  isOpen,
  defaultOpen = false,
  onOpenChange,
  static: isStatic,
  className,
  children,
  ...rest
}, ref) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = isOpen ?? internalOpen;
  const id = useId();
  const inList = useContext(InList);
  const hasBody = children != null;
  const collapsible = hasBody && !isStatic;
  const expanded = isStatic || open;

  function toggle() {
    if (isOpen === undefined) setInternalOpen(!open);
    onOpenChange?.(!open);
  }

  const head = (
    <>
      <span className="dhk-numitem__index">{index}</span>
      <span>
        <span className="dhk-numitem__title">{title}</span>
        {equation != null && <span className="dhk-numitem__equation">{equation}</span>}
      </span>
      {sign != null && <span className="dhk-numitem__sign" aria-hidden>{collapsible ? (open ? '−' : '+') : sign}</span>}
    </>
  );

  return (
    <div ref={ref} role={inList ? 'listitem' : undefined} {...rest} className={cn('dhk-numitem', className)}>
      {collapsible ? (
        <button
          type="button"
          className="dhk-numitem__head"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={toggle}
        >
          {head}
        </button>
      ) : (
        <div className="dhk-numitem__head">{head}</div>
      )}
      {hasBody && expanded && (
        <div className="dhk-numitem__body" id={id}>
          {signal != null && <span className="dhk-numitem__signal">{signal}</span>}
          {children}
        </div>
      )}
    </div>
  );
});
