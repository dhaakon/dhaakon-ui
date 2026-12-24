'use client';

import {
  forwardRef, isValidElement,
  type ForwardedRef, type ReactElement, type ReactNode, type RefAttributes,
} from 'react';
import {
  Select as AriaSelect,
  Popover,
  ListBox,
  ListBoxItem,
  type SelectProps as AriaSelectProps,
  type ListBoxItemProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { CheckIcon } from '../../lib/icons';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';
import { SelectTrigger } from './SelectTrigger';

export interface SelectProps<T extends object>
  extends Omit<AriaSelectProps<T>, 'children' | 'className' | 'selectedKey' | 'defaultSelectedKey' | 'onSelectionChange'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  /** Shown while nothing is selected. Defaults to React Aria's localized "Select an item". */
  placeholder?: string;
  /** `<SelectItem>` elements, or a render function when using `items`. */
  children: ReactNode | ((item: T) => ReactNode);
  /** Data-driven options; pair with a render function for `children`. */
  items?: Iterable<T>;
  className?: string;
}

/**
 * Single-choice dropdown. Typeahead, arrow-key navigation, collision-aware
 * positioning and screen-reader announcements come from React Aria.
 *
 * The selection is `value` / `defaultValue` / `onChange`, an item `id` or
 * `null` — the same three names every other form control here uses.
 *
 * ```tsx
 * <Select label="Region" defaultValue="nuc" onChange={setRegion}>
 *   <SelectItem id="nuc">homelab-nuc-1</SelectItem>
 * </Select>
 * ```
 */
export const Select = forwardRef(function Select<T extends object>(
  { label, description, errorMessage, placeholder, children, items, className, ...rest }: SelectProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaSelect
      {...rest}
      ref={ref}
      placeholder={placeholder}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-field', className)}
    >
      {({ isInvalid }) => <>
        {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
        <SelectTrigger isInvalid={isInvalid} isControlled={rest.value !== undefined} />
        <ControlMessages description={description} errorMessage={errorMessage} />
        <Popover className="dhk-popover">
          <ListBox className="dhk-listbox" items={items}>
            {children as never}
          </ListBox>
        </Popover>
      </>}
    </AriaSelect>
  );
}) as <T extends object>(props: SelectProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;

/**
 * The text an option reads as, taken from its children without rendering them:
 * strings and numbers, joined across fragments, arrays and element children.
 */
function textOf(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number' || typeof node === 'bigint') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

export interface SelectItemProps extends Omit<ListBoxItemProps, 'className' | 'children'> {
  className?: string;
  children?: ReactNode;
  /**
   * What the option reads as: for typeahead, and as the label the trigger shows
   * once it is selected. Derived from the text in `children`; pass it when the
   * children are components that render their own text.
   */
  textValue?: string;
}

/**
 * One option, shared by `Select` and `ComboBox`.
 *
 * The check mark means the children are elements rather than bare text, so
 * React Aria cannot derive the item's text on its own — it is collected from
 * the children here (`Region {n}`, `<b>eu</b>-west`, …).
 */
export function SelectItem({ className, children, textValue, ...rest }: SelectItemProps) {
  return (
    <ListBoxItem
      {...rest}
      textValue={textValue ?? (textOf(children).trim() || undefined)}
      className={cn('dhk-listbox__item', className)}
    >
      <span className="dhk-listbox__label">{children}</span>
      <CheckIcon className="dhk-listbox__check" />
    </ListBoxItem>
  );
}
