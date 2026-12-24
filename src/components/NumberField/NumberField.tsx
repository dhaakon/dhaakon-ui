'use client';

import { forwardRef, type ReactNode, type Ref } from 'react';
import {
  NumberField as AriaNumberField,
  Group,
  Input as AriaInput,
  Button as AriaButton,
  type NumberFieldProps as AriaNumberFieldProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';

export interface NumberFieldProps extends Omit<AriaNumberFieldProps, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  /** Hide the +/− steppers; arrow keys and scroll still work. */
  hideSteppers?: boolean;
  className?: string;
  /** The text input, for focusing or measuring it. */
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * A numeric input with steppers, clamping and locale-aware formatting.
 *
 * Prefer this to `<Input type="number">`: it parses what the user's locale
 * actually types (grouping separators, decimal commas), clamps to
 * `minValue`/`maxValue`, and exposes the value as a real number rather than a
 * string. `formatOptions` takes `Intl.NumberFormat` options for units,
 * currency and percent.
 */
export const NumberField = forwardRef<HTMLDivElement, NumberFieldProps>(function NumberField(
  { label, description, errorMessage, hideSteppers, className, inputRef, ...rest },
  ref,
) {
  return (
    <AriaNumberField
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-field', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <Group className="dhk-numberfield__box">
        {/* The steppers carry no aria-label of their own: React Aria names them
            "Decrease"/"Increase" in the user's language and adds the field label. */}
        {!hideSteppers && (
          <AriaButton slot="decrement" className="dhk-numberfield__step">−</AriaButton>
        )}
        <AriaInput ref={inputRef} />
        {!hideSteppers && (
          <AriaButton slot="increment" className="dhk-numberfield__step">+</AriaButton>
        )}
      </Group>
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaNumberField>
  );
});
