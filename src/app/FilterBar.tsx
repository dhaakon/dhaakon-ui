'use client';

import { forwardRef, useEffect, useId, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from '../components/Button/Button';
import { XIcon } from '../lib/icons';
import { useMergedRef } from './mergeRefs';

export interface AppliedFilter {
  id: string;
  label: ReactNode;
}

export interface FilterBarProps extends HTMLAttributes<HTMLDivElement> {
  /** A `<SearchField>`; stretches to fill the row. */
  search?: ReactNode;
  /** Filter controls — `<Select>`s, or `<Popover>`s holding checkbox groups. */
  filters?: ReactNode;
  /** Right-aligned: view toggles, an export button. */
  end?: ReactNode;
  /** Chips for what is currently applied. */
  applied?: readonly AppliedFilter[];
  onRemoveFilter?: (id: string) => void;
  onClearAll?: () => void;
  /** Result count, shown beside the chips and announced when it changes. */
  resultCount?: ReactNode;
  /** Prefix of each chip's remove button name: "Remove filter status: running". */
  removeLabel?: string;
  clearAllLabel?: ReactNode;
}

/**
 * Search, filter controls, and chips for what is currently applied.
 *
 * Always show the applied filters. An empty table with a filter silently in
 * effect is the most common way a list appears broken.
 */
export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(function FilterBar({
  search,
  filters,
  end,
  applied = [],
  onRemoveFilter,
  onClearAll,
  resultCount,
  removeLabel = 'Remove filter',
  clearAllLabel = 'Clear all',
  className,
  ...rest
}, ref) {
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useMergedRef(rootRef, ref);
  const appliedRef = useRef<HTMLDivElement>(null);
  // Removing a chip unmounts the button that had focus. Without this the
  // keyboard lands on <body> and the next Tab starts from the top of the page.
  const refocus = useRef<number | null>(null);
  useEffect(() => {
    const index = refocus.current;
    if (index == null) return;
    refocus.current = null;
    const host = appliedRef.current;
    if (!host || host.contains(document.activeElement)) return;
    const buttons = host.querySelectorAll<HTMLElement>('.dhk-filterbar__remove');
    // Next chip, else the (now chip-less) row, else the first control of the bar when the row is hidden.
    const fallback = host.hidden ? rootRef.current?.querySelector<HTMLElement>('input, select, button, a[href]') : host;
    (buttons[Math.min(index, buttons.length - 1)] ?? fallback)?.focus();
  });

  return (
    <div className={cn('dhk-filterbar', className)} {...rest} ref={setRefs}>
      <div className="dhk-filterbar__row">
        {search != null && <div className="dhk-filterbar__search">{search}</div>}
        {filters}
        {end != null && <div className="dhk-filterbar__end">{end}</div>}
      </div>
      {/* Kept mounted so the status region exists before its first update, and so focus has somewhere to land. */}
      <div className="dhk-filterbar__applied" ref={appliedRef} tabIndex={-1} hidden={applied.length === 0 && resultCount == null}>
        <span className="dhk-filterbar__count" role="status">{resultCount}</span>
        {applied.map((f, index) => (
          <span className="dhk-badge" key={f.id}>
            <span id={`${baseId}-${index}-label`}>{f.label}</span>
            {onRemoveFilter && (
              <button
                type="button"
                className="dhk-tag__remove dhk-filterbar__remove"
                id={`${baseId}-${index}-remove`}
                aria-label={removeLabel}
                aria-labelledby={`${baseId}-${index}-remove ${baseId}-${index}-label`}
                onClick={() => {
                  refocus.current = index;
                  onRemoveFilter(f.id);
                }}
              >
                <XIcon />
              </button>
            )}
          </span>
        ))}
        {applied.length > 0 && onClearAll && (
          <Button
            variant="link"
            onClick={() => {
              refocus.current = 0;
              onClearAll();
            }}
            style={{ fontSize: 'var(--dhk-text-xs)' }}
          >
            {clearAllLabel}
          </Button>
        )}
      </div>
    </div>
  );
});
