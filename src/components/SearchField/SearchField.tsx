'use client';

import { forwardRef, type ReactNode, type Ref } from 'react';
import {
  SearchField as AriaSearchField,
  Group,
  Input as AriaInput,
  Button as AriaButton,
  type SearchFieldProps as AriaSearchFieldProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { SearchIcon, XIcon } from '../../lib/icons';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';

export interface SearchFieldProps extends Omit<AriaSearchFieldProps, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  placeholder?: string;
  className?: string;
  /** The text input, for focusing it (a "/" shortcut, say) or measuring it. */
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * A search input with a clear button and Escape-to-clear.
 *
 * Renders `type="search"` with the right role, so screen readers announce it
 * as a search field rather than a generic text box. The clear button is
 * hidden while the field is empty.
 */
export const SearchField = forwardRef<HTMLDivElement, SearchFieldProps>(function SearchField(
  { label, description, errorMessage, placeholder, className, inputRef, ...rest },
  ref,
) {
  return (
    <AriaSearchField
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-field', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      {/* A Group, so hover, focus, invalid and disabled reach the box as data attributes. */}
      <Group role="presentation" className="dhk-searchfield__box">
        <SearchIcon className="dhk-searchfield__icon" />
        <AriaInput ref={inputRef} placeholder={placeholder} />
        {/* Unlabelled on purpose: React Aria names it "Clear search" in the user's language. */}
        <AriaButton className="dhk-searchfield__clear">
          <XIcon />
        </AriaButton>
      </Group>
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaSearchField>
  );
});
