'use client';

import { forwardRef, useId, type ReactNode } from 'react';
import {
  Checkbox as AriaCheckbox,
  CheckboxGroup as AriaCheckboxGroup,
  type CheckboxProps as AriaCheckboxProps,
  type CheckboxGroupProps as AriaCheckboxGroupProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';
import { CheckIcon, MinusIcon } from '../../lib/icons';
import { ControlLabel, ControlMessages, invalidFrom, joinIds } from '../Field/ControlParts';

export interface CheckboxProps extends Omit<AriaCheckboxProps, 'children' | 'className'> {
  /** The label. It alone is the accessible name. */
  children?: ReactNode;
  /** Secondary line under the label, announced as the checkbox's description. */
  description?: ReactNode;
  className?: string;
}

/**
 * A single checkbox. Supports `isIndeterminate` for parent/child trees.
 * Keyboard, labelling and form integration come from React Aria.
 */
export const Checkbox = forwardRef<HTMLLabelElement, CheckboxProps>(function Checkbox(
  { children, description, className, ...rest },
  ref,
) {
  const id = useId();
  const hasDescription = hasFieldMessage(description);
  // Everything inside a <label> becomes the accessible name. Point the input at
  // the two lines separately so a description is announced as one, after the
  // role and state, instead of being run into the name.
  const split = hasDescription && children != null && !rest['aria-label'] && !rest['aria-labelledby'];
  return (
    <AriaCheckbox
      {...rest}
      ref={ref}
      aria-labelledby={split ? `${id}-label` : rest['aria-labelledby']}
      aria-describedby={joinIds(rest['aria-describedby'], hasDescription && `${id}-desc`)}
      className={cn('dhk-checkbox', className)}
    >
      {({ isIndeterminate }) => (
        <>
          <span className="dhk-checkbox__box" aria-hidden>
            {isIndeterminate ? <MinusIcon /> : <CheckIcon />}
          </span>
          {(children != null || hasDescription) && (
            <span className="dhk-checkbox__text">
              {children != null && <span id={`${id}-label`}>{children}</span>}
              {hasDescription && <span id={`${id}-desc`} className="dhk-control-desc">{description}</span>}
            </span>
          )}
        </>
      )}
    </AriaCheckbox>
  );
});

export interface CheckboxGroupProps extends Omit<AriaCheckboxGroupProps, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the group into its invalid state. */
  errorMessage?: ReactNode;
  orientation?: 'vertical' | 'horizontal';
  children: ReactNode;
  className?: string;
}

/** Groups checkboxes under one label with shared validation. */
export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup(
  { label, description, errorMessage, orientation = 'vertical', children, className, ...rest },
  ref,
) {
  return (
    <AriaCheckboxGroup
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      data-orientation={orientation}
      className={cn('dhk-control-group', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <div className="dhk-control-group__items">{children}</div>
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaCheckboxGroup>
  );
});
