'use client';

import {
  forwardRef,
  type ForwardedRef, type ReactElement, type ReactNode, type Ref, type RefAttributes,
} from 'react';
import {
  ComboBox as AriaComboBox,
  Input as AriaInput,
  Group,
  Button as AriaButton,
  Popover,
  ListBox,
  type ComboBoxProps as AriaComboBoxProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';
import { ChevronDownIcon, SearchIcon } from '../../lib/icons';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';

export interface ComboBoxProps<T extends object>
  extends Omit<AriaComboBoxProps<T>, 'children' | 'className' | 'selectedKey' | 'defaultSelectedKey' | 'onSelectionChange'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  placeholder?: string;
  /** Show a leading magnifier instead of the trailing chevron. */
  searchIcon?: boolean;
  /**
   * Shown in the popover when filtering yields nothing. Pass `null` to keep
   * the popover closed instead; it also stays closed with `allowsCustomValue`,
   * where text that matches nothing is a valid answer.
   */
  emptyText?: ReactNode;
  children: ReactNode | ((item: T) => ReactNode);
  items?: Iterable<T>;
  className?: string;
  /** The text input, for focusing or measuring it. */
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * A text input that filters a list — autocomplete with free typing.
 * Reuses `SelectItem` for options.
 *
 * Reach for `Select` when the value must come from the list and the list is
 * short; `ComboBox` when it is long enough to need filtering. The selection
 * is `value` / `defaultValue` / `onChange`, as on `Select`; the typed text is
 * `inputValue` / `onInputChange`.
 */
export const ComboBox = forwardRef(function ComboBox<T extends object>(
  {
    label, description, errorMessage, placeholder, searchIcon, emptyText = 'No matches',
    children, items, className, inputRef, ...rest
  }: ComboBoxProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaComboBox
      {...rest}
      ref={ref}
      // React Aria closes the popover when nothing matches, so without this the
      // empty message below could never be seen.
      allowsEmptyCollection={rest.allowsEmptyCollection ?? (hasFieldMessage(emptyText) && !rest.allowsCustomValue)}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-field', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <Group className="dhk-combobox-input">
        {searchIcon && <SearchIcon className="dhk-combobox-input__icon" />}
        <AriaInput ref={inputRef} placeholder={placeholder} />
        {!searchIcon && (
          // No aria-label here: React Aria names it "Show suggestions" in the
          // user's language and ties it to the field's label.
          <AriaButton className="dhk-combobox-input__btn">
            <ChevronDownIcon />
          </AriaButton>
        )}
      </Group>
      <ControlMessages description={description} errorMessage={errorMessage} />
      <Popover className="dhk-popover">
        <ListBox
          className="dhk-listbox"
          items={items}
          renderEmptyState={() => <div className="dhk-listbox__empty">{emptyText}</div>}
        >
          {children as never}
        </ListBox>
      </Popover>
    </AriaComboBox>
  );
}) as <T extends object>(props: ComboBoxProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;
