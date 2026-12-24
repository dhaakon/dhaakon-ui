'use client';

import {
  forwardRef,
  type ForwardedRef, type ReactElement, type ReactNode, type RefAttributes,
} from 'react';
import {
  DateField as AriaDateField,
  TimeField as AriaTimeField,
  DateInput,
  DateSegment,
  type DateFieldProps as AriaDateFieldProps,
  type TimeFieldProps as AriaTimeFieldProps,
  type DateValue,
  type TimeValue,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';

/**
 * The segmented `<DateInput>` body, shared by DateField, TimeField and the
 * pickers. Inside a DateRangePicker each half must declare which end it is,
 * so `slot` is required there.
 */
export function Segments({ className, slot }: { className?: string; slot?: 'start' | 'end' }) {
  return (
    <DateInput slot={slot} className={cn('dhk-dateinput', className)}>
      {(segment) => <DateSegment segment={segment} className="dhk-datesegment" />}
    </DateInput>
  );
}

export interface DateFieldProps<T extends DateValue>
  extends Omit<AriaDateFieldProps<T>, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  className?: string;
}

/**
 * A date typed segment by segment — no popover.
 *
 * Segment order and separators follow the user's locale, arrow keys increment
 * the focused part, and the whole thing is announced as one value. Values are
 * `@internationalized/date` objects (`parseDate('2026-09-01')`), not JS `Date`,
 * because a calendar date has no timezone.
 */
export const DateField = forwardRef(function DateField<T extends DateValue>(
  { label, description, errorMessage, className, ...rest }: DateFieldProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaDateField
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-datefield', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      {/* The input is the box: it is the element React Aria marks hovered,
          focus-within, invalid and disabled, which is what the box styles key off. */}
      <Segments className="dhk-datefield__box" />
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaDateField>
  );
}) as <T extends DateValue>(props: DateFieldProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;

export interface TimeFieldProps<T extends TimeValue>
  extends Omit<AriaTimeFieldProps<T>, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  className?: string;
}

/** The same segmented treatment for a time of day. 12/24-hour follows the locale. */
export const TimeField = forwardRef(function TimeField<T extends TimeValue>(
  { label, description, errorMessage, className, ...rest }: TimeFieldProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaTimeField
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-datefield', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <Segments className="dhk-datefield__box" />
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaTimeField>
  );
}) as <T extends TimeValue>(props: TimeFieldProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;
