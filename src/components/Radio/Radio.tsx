'use client';

import { forwardRef, useId, type ReactNode } from 'react';
import {
  Radio as AriaRadio,
  RadioGroup as AriaRadioGroup,
  type RadioProps as AriaRadioProps,
  type RadioGroupProps as AriaRadioGroupProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';
import { ControlLabel, ControlMessages, invalidFrom, joinIds } from '../Field/ControlParts';

export interface RadioProps extends Omit<AriaRadioProps, 'children' | 'className'> {
  /** The label. It alone is the accessible name. */
  children?: ReactNode;
  /** Secondary line under the label, announced as the option's description. */
  description?: ReactNode;
  className?: string;
}

/** One option of a `RadioGroup`. */
export const Radio = forwardRef<HTMLLabelElement, RadioProps>(function Radio(
  { children, description, className, ...rest },
  ref,
) {
  const id = useId();
  const hasDescription = hasFieldMessage(description);
  // See Checkbox: keep the description out of the accessible name.
  const split = hasDescription && children != null && !rest['aria-label'] && !rest['aria-labelledby'];
  return (
    <AriaRadio
      {...rest}
      ref={ref}
      aria-labelledby={split ? `${id}-label` : rest['aria-labelledby']}
      aria-describedby={joinIds(rest['aria-describedby'], hasDescription && `${id}-desc`)}
      className={cn('dhk-radio', className)}
    >
      <span className="dhk-radio__dot" aria-hidden />
      {(children != null || hasDescription) && (
        <span className="dhk-radio__text">
          {children != null && <span id={`${id}-label`}>{children}</span>}
          {hasDescription && <span id={`${id}-desc`} className="dhk-control-desc">{description}</span>}
        </span>
      )}
    </AriaRadio>
  );
});

export interface RadioGroupProps extends Omit<AriaRadioGroupProps, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the group into its invalid state. */
  errorMessage?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A single-choice group. Arrow keys move between options and wrap, per
 * WAI-ARIA — handled by React Aria.
 */
export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { label, description, errorMessage, orientation = 'vertical', children, className, ...rest },
  ref,
) {
  return (
    <AriaRadioGroup
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      orientation={orientation}
      className={cn('dhk-control-group', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <div className="dhk-control-group__items">{children}</div>
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaRadioGroup>
  );
});
