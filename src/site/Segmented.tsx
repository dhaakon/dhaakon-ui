'use client';

import { forwardRef, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import { useLocale } from 'react-aria-components';
import { cn } from '../lib/cn';

export interface SegmentedOption {
  value: string;
  label: string;
  isDisabled?: boolean;
}

export interface SegmentedProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
  options: readonly SegmentedOption[];
  value?: string;
  defaultValue?: string;
  /** Called with the option that was chosen; not when it was the selected one already. */
  onChange?: (value: string) => void;
  /** Show the "01 / 03" position counter above the control. Default true. */
  counter?: boolean;
  /** Names the group. Use this or `aria-labelledby`. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

/**
 * The numbered pill switcher — `01 Practitioner / 02 Educator / 03 Systems builder`.
 *
 * It is a single choice among options, so it is exposed as a radio group: one
 * tab stop, arrows move and select. It makes no claim about what the choice
 * controls; for content panels tied to each option, use `Tabs`.
 */
export const Segmented = forwardRef<HTMLDivElement, SegmentedProps>(function Segmented({
  options,
  value,
  defaultValue,
  onChange,
  counter = true,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  className,
  ...rest
}, ref) {
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? '');
  const current = value ?? internal;
  const selectedIndex = options.findIndex((o) => o.value === current);
  const { direction } = useLocale();
  const listRef = useRef<HTMLDivElement>(null);
  const pad = (n: number) => String(n).padStart(2, '0');
  // With nothing selected (a stale or empty value) the first usable option keeps the group reachable.
  const tabStop = selectedIndex >= 0 && !options[selectedIndex].isDisabled ? selectedIndex : options.findIndex((o) => !o.isDisabled);

  function select(v: string) {
    if (v === current) return;
    if (value === undefined) setInternal(v);
    onChange?.(v);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    // With a modifier these belong to the browser: Alt+← goes back, Ctrl+Home to the top.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const enabled = options.map((o, i) => (o.isDisabled ? -1 : i)).filter((i) => i >= 0);
    if (enabled.length === 0) return;
    const at = enabled.indexOf(tabStop);
    let next: number;
    if (e.key === forward || e.key === 'ArrowDown') next = enabled[(at + 1) % enabled.length];
    else if (e.key === backward || e.key === 'ArrowUp') next = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') next = enabled[0];
    else if (e.key === 'End') next = enabled[enabled.length - 1];
    else return;
    e.preventDefault();
    select(options[next].value);
    listRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div ref={ref} {...rest} className={cn('dhk-segmented', className)}>
      {counter && (
        <span className="dhk-segmented__count" aria-hidden>
          {pad(selectedIndex + 1)} / {pad(options.length)}
        </span>
      )}
      {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus -- its radios take focus, one at a time */}
      <div ref={listRef} className="dhk-segmented__list" role="radiogroup" aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} onKeyDown={onKeyDown}>
        {options.map((o, i) => {
          const selected = i === selectedIndex;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={o.isDisabled}
              tabIndex={i === tabStop ? 0 : -1}
              className="dhk-segmented__item"
              onClick={() => select(o.value)}
            >
              <span className="dhk-segmented__item-index" aria-hidden>{pad(i + 1)}</span>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
});
