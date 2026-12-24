'use client';

import { forwardRef, useState, type ReactNode } from 'react';
import {
  Autocomplete,
  Button,
  FieldError,
  Input,
  ListBox,
  ListBoxItem,
  Popover,
  SearchField,
  Select,
  Text,
  useFilter,
  type SelectProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';
import { CheckIcon, SearchIcon, XIcon } from '../../lib/icons';
import { ControlLabel } from '../Field/ControlParts';
import { SelectTrigger } from '../Select/SelectTrigger';

export interface MultiSelectOption {
  /** Stable unique string key, also used when the field submits in a form. */
  id: string;
  label: string;
  description?: string;
  isDisabled?: boolean;
}

export interface MultiSelectProps extends Omit<
  SelectProps<MultiSelectOption, 'multiple'>,
  'children' | 'className' | 'selectionMode' | 'value' | 'defaultValue' | 'onChange'
> {
  /** Visible label. A string, because it also names the search box inside the popover. */
  label: string;
  options: readonly MultiSelectOption[];
  /** Selected option ids (controlled). */
  value?: readonly string[];
  /** Selected option ids (uncontrolled). */
  defaultValue?: readonly string[];
  onChange?: (value: string[]) => void;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  /** Accessible name of the search box. Defaults to `Search ${label}`. */
  searchLabel?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /**
   * The line of keyboard help under the list. Replace it to translate it, or
   * pass `null` to leave it out.
   */
  instructions?: ReactNode;
  className?: string;
}

/** Searchable multiple selection with one owner for selection, validation and form data. */
export const MultiSelect = forwardRef<HTMLDivElement, MultiSelectProps>(function MultiSelect({
  label,
  options,
  value,
  defaultValue,
  onChange,
  description,
  errorMessage,
  searchLabel,
  searchPlaceholder = 'Search options…',
  emptyText = 'No matching options',
  placeholder = 'Choose options…',
  instructions = 'Select multiple options. Escape clears search, then closes.',
  className,
  isInvalid,
  ...rest
}, ref) {
  const hasError = hasFieldMessage(errorMessage);
  const { contains } = useFilter({ sensitivity: 'base' });
  // What a form reset asks a controlled field to go back to. React Aria uses the
  // first value for a single select and nothing for a multiple one.
  const [initialValue] = useState(value);

  return (
    <Select<MultiSelectOption, 'multiple'>
      {...rest}
      ref={ref}
      selectionMode="multiple"
      value={value}
      defaultValue={defaultValue ?? initialValue}
      onChange={(keys) => onChange?.(keys.map(String))}
      placeholder={placeholder}
      isInvalid={isInvalid ?? (hasError || undefined)}
      className={cn('dhk-field dhk-multiselect', className)}
    >
      {({ isInvalid: validationInvalid }) => <>
      <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>
      <SelectTrigger isInvalid={validationInvalid} isControlled={value !== undefined} />
      {description != null && <Text slot="description" className="dhk-control-desc">{description}</Text>}
      <FieldError className="dhk-control-error">{hasError ? errorMessage : undefined}</FieldError>
      <Popover className="dhk-popover dhk-multiselect__popover" placement="bottom start">
        <Autocomplete filter={contains}>
          <SearchField aria-label={searchLabel ?? `Search ${label}`} className="dhk-multiselect__search">
            <SearchIcon aria-hidden="true" />
            <Input autoFocus placeholder={searchPlaceholder} />
            {/* Unlabelled on purpose: React Aria names it "Clear search" in the user's language. */}
            <Button><XIcon /></Button>
          </SearchField>
          <ListBox<MultiSelectOption>
            items={options}
            className="dhk-listbox dhk-multiselect__list"
            renderEmptyState={() => <div className="dhk-listbox__empty">{emptyText}</div>}
          >
            {(option) => (
              <ListBoxItem
                id={option.id}
                textValue={option.label}
                isDisabled={option.isDisabled}
                className="dhk-listbox__item dhk-multiselect__option"
              >
                <span>
                  <Text slot="label">{option.label}</Text>
                  {option.description && <Text slot="description" className="dhk-multiselect__description">{option.description}</Text>}
                </span>
                <CheckIcon className="dhk-listbox__check" />
              </ListBoxItem>
            )}
          </ListBox>
        </Autocomplete>
        {hasFieldMessage(instructions) && <p className="dhk-multiselect__hint">{instructions}</p>}
      </Popover>
      </>}
    </Select>
  );
});
