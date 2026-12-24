import { useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { Button, SelectStateContext, SelectValue } from 'react-aria-components';
import { ChevronDownIcon } from '../../lib/icons';

const useIsomorphicLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** Marks the options a reset goes back to, without changing which are selected now. */
function markDefaults(select: HTMLSelectElement, keys: unknown) {
  const defaults = new Set([keys].flat().filter((key) => key != null).map(String));
  const options = Array.from(select.options, (option) => ({ option, selected: option.selected }));
  for (const { option } of options) {
    const isDefault = defaults.has(option.value);
    if (option.defaultSelected !== isDefault) option.defaultSelected = isDefault;
  }
  for (const { option, selected } of options) {
    if (option.selected !== selected) option.selected = selected;
  }
}

/**
 * The button that `Select` and `MultiSelect` open from. Not part of the public API.
 *
 * It also completes React Aria's form reset. The value is submitted by a hidden
 * `<select>`, which the browser resets to the options marked as default once the
 * `reset` event is over. React Aria marks none, so the field would show its
 * default again and submit nothing.
 */
export function SelectTrigger({ isInvalid, isControlled }: { isInvalid: boolean; isControlled: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const state = useContext(SelectStateContext);
  const collection = state?.collection;
  const resetsTo = isControlled ? state?.value : state?.defaultValue;

  useIsomorphicLayoutEffect(() => {
    const select = ref.current?.closest('.dhk-field')
      ?.querySelector<HTMLSelectElement>('[data-testid="hidden-select-container"] select');
    if (select) markDefaults(select, resetsTo);
  }, [collection, resetsTo]);

  return (
    <Button
      ref={ref}
      className="dhk-select-trigger"
      // RAC filters aria-invalid from Button props and never marks the trigger
      // itself. Forward the Select's validation state, native validation
      // included, to both the accessibility tree and the stylesheet.
      render={(buttonProps) => (
        // eslint-disable-next-line jsx-a11y/role-supports-aria-props -- deprecated on a button since ARIA 1.2, and still exposed by browsers
        <button {...buttonProps} aria-invalid={isInvalid || undefined} data-invalid={isInvalid || undefined} />
      )}
    >
      <SelectValue className="dhk-select-trigger__value">
        {({ isPlaceholder, selectedText, defaultChildren }) => (isPlaceholder ? defaultChildren : selectedText)}
      </SelectValue>
      <ChevronDownIcon className="dhk-select-trigger__chevron" />
    </Button>
  );
}
