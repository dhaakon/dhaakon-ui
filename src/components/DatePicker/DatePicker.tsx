'use client';

import {
  forwardRef,
  type ForwardedRef, type ReactElement, type ReactNode, type RefAttributes,
} from 'react';
import {
  DatePicker as AriaDatePicker,
  DateRangePicker as AriaDateRangePicker,
  Group,
  Button as AriaButton,
  Popover,
  Dialog,
  type DatePickerProps as AriaDatePickerProps,
  type DateRangePickerProps as AriaDateRangePickerProps,
  type DateValue,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { CalendarIcon } from '../../lib/icons';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';
import { Segments } from '../DateField/DateField';
import { Calendar, RangeCalendar } from '../Calendar/Calendar';

export interface DatePickerProps<T extends DateValue>
  extends Omit<AriaDatePickerProps<T>, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  className?: string;
}

/**
 * A segmented date input with a calendar popover.
 *
 * Both routes stay open: type the date directly, or pick it. That matters —
 * a calendar-only control is slow for a date you already know.
 */
export const DatePicker = forwardRef(function DatePicker<T extends DateValue>(
  { label, description, errorMessage, className, ...rest }: DatePickerProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaDatePicker
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-datefield', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <Group className="dhk-datefield__box">
        <Segments />
        {/* No aria-label: React Aria names the button "Calendar" in the user's
            language and ties it to the field's label. */}
        <AriaButton className="dhk-field-trigger">
          <CalendarIcon />
        </AriaButton>
      </Group>
      <ControlMessages description={description} errorMessage={errorMessage} />
      <Popover className="dhk-popover dhk-popover--calendar">
        <Dialog>
          <Calendar />
        </Dialog>
      </Popover>
    </AriaDatePicker>
  );
}) as <T extends DateValue>(props: DatePickerProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;

export interface DateRangePickerProps<T extends DateValue>
  extends Omit<AriaDateRangePickerProps<T>, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  className?: string;
}

/** Start and end dates in one control, backed by a two-ended calendar. */
export const DateRangePicker = forwardRef(function DateRangePicker<T extends DateValue>(
  { label, description, errorMessage, className, ...rest }: DateRangePickerProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaDateRangePicker
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-datefield', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <Group className="dhk-datefield__box">
        <div className="dhk-daterange__inputs">
          <Segments slot="start" />
          <span aria-hidden className="dhk-daterange__sep">–</span>
          <Segments slot="end" />
        </div>
        <AriaButton className="dhk-field-trigger">
          <CalendarIcon />
        </AriaButton>
      </Group>
      <ControlMessages description={description} errorMessage={errorMessage} />
      <Popover className="dhk-popover dhk-popover--calendar">
        <Dialog>
          <RangeCalendar />
        </Dialog>
      </Popover>
    </AriaDateRangePicker>
  );
}) as <T extends DateValue>(props: DateRangePickerProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;
