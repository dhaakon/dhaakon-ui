'use client';

import { type ReactNode } from 'react';
import {
  Label,
  Text,
  TagGroup as AriaTagGroup,
  TagList as AriaTagList,
  Tag as AriaTag,
  Button as AriaButton,
  type TagGroupProps as AriaTagGroupProps,
  type TagListProps as AriaTagListProps,
  type TagProps as AriaTagProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';
import { XIcon } from '../../lib/icons';

export interface TagGroupProps extends Omit<AriaTagGroupProps, 'className'> {
  /** Visible label; it names the tag list. Without one, pass `aria-label`. */
  label?: ReactNode;
  description?: ReactNode;
  /** Shown instead of the description, and announced with the list. */
  errorMessage?: ReactNode;
  className?: string;
}

/**
 * A set of removable/selectable tags — filters, recipients, labels.
 *
 * `Badge` is the static cousin: use it for read-only status. Reach for
 * `TagGroup` as soon as a chip can be selected or removed, since it brings
 * arrow-key navigation and Delete/Backspace removal.
 */
export function TagGroup({ label, description, errorMessage, className, children, ...rest }: TagGroupProps) {
  const hasError = hasFieldMessage(errorMessage);
  return (
    <AriaTagGroup {...rest} className={cn('dhk-taggroup', className)}>
      {/* React Aria's Label and Text are what tie these to the list's
          aria-labelledby / aria-describedby; a bare span is only decoration. */}
      {label != null && <Label className="dhk-control-label">{label}</Label>}
      {children}
      {description != null && !hasError && (
        <Text slot="description" className="dhk-control-desc">{description}</Text>
      )}
      {hasError && <Text slot="errorMessage" className="dhk-control-error">{errorMessage}</Text>}
    </AriaTagGroup>
  );
}

export interface TagListProps<T extends object> extends Omit<AriaTagListProps<T>, 'className'> {
  className?: string;
}

export function TagList<T extends object>({ className, ...rest }: TagListProps<T>) {
  return <AriaTagList {...rest} className={cn('dhk-taglist', className)} />;
}

export interface TagProps extends Omit<AriaTagProps, 'className' | 'children'> {
  children?: ReactNode;
  /**
   * Wording of the remove button, read before the tag's own text. Defaults to
   * React Aria's "Remove", translated to the active locale.
   */
  removeLabel?: string;
  className?: string;
}

/**
 * One tag. Renders a remove button automatically when the parent `TagGroup`
 * has an `onRemove` handler.
 *
 * A tag whose children are plain text is its own `textValue`; give any other
 * tag a `textValue`.
 */
export function Tag({ children, className, textValue, removeLabel, ...rest }: TagProps) {
  return (
    <AriaTag
      {...rest}
      // The wrapper always passes a render function, so React Aria can no
      // longer read a string child itself.
      textValue={textValue ?? (typeof children === 'string' ? children : undefined)}
      className={cn('dhk-tag', className)}
    >
      {({ allowsRemoving }) => (
        <>
          {children}
          {allowsRemoving && (
            <AriaButton
              slot="remove"
              className="dhk-tag__remove"
              // Left alone, the slot supplies a localized label and points it
              // at this tag ("Remove brain"); a literal here would replace it.
              {...(removeLabel != null ? { 'aria-label': removeLabel } : null)}
            >
              <XIcon />
            </AriaButton>
          )}
        </>
      )}
    </AriaTag>
  );
}
