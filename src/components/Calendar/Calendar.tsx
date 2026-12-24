'use client';

import {
  forwardRef,
  type ForwardedRef, type ReactElement, type ReactNode, type RefAttributes,
} from 'react';
import {
  Calendar as AriaCalendar,
  RangeCalendar as AriaRangeCalendar,
  CalendarGrid,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarGridBody,
  CalendarCell,
  Button as AriaButton,
  Heading,
  Text,
  useLocale,
  type CalendarProps as AriaCalendarProps,
  type RangeCalendarProps as AriaRangeCalendarProps,
  type DateValue,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';
import { ChevronLeftIcon, ChevronRightIcon } from '../../lib/icons';

function Header() {
  // "Previous" sits at the inline start, so its arrow has to point there too:
  // left in a left-to-right locale, right in a right-to-left one.
  const { direction } = useLocale();
  const Back = direction === 'rtl' ? ChevronRightIcon : ChevronLeftIcon;
  const Forward = direction === 'rtl' ? ChevronLeftIcon : ChevronRightIcon;
  // No aria-labels: React Aria names both buttons in the user's language.
  return (
    <header className="dhk-calendar__header">
      <AriaButton slot="previous" className="dhk-calendar__nav">
        <Back />
      </AriaButton>
      <Heading className="dhk-calendar__heading" />
      <AriaButton slot="next" className="dhk-calendar__nav">
        <Forward />
      </AriaButton>
    </header>
  );
}

/** One grid per visible month, so `visibleDuration={{ months: 2 }}` shows both. */
function Grids({ months }: { months: number }) {
  const grids = Array.from({ length: Math.max(1, Math.floor(months)) }, (_, offset) => (
    <CalendarGrid key={offset} offset={{ months: offset }} className="dhk-calendar__grid">
      <CalendarGridHeader>
        {(day) => <CalendarHeaderCell className="dhk-calendar__weekday">{day}</CalendarHeaderCell>}
      </CalendarGridHeader>
      <CalendarGridBody>
        {(date) => <CalendarCell date={date} className="dhk-calendar__cell" />}
      </CalendarGridBody>
    </CalendarGrid>
  ));
  return grids.length === 1 ? grids[0] : <div className="dhk-calendar__months">{grids}</div>;
}

export interface CalendarProps<T extends DateValue>
  extends Omit<AriaCalendarProps<T>, 'children' | 'className'> {
  /** Shown under the grid. Pair it with `isInvalid`. */
  errorMessage?: ReactNode;
  className?: string;
}

/**
 * A month grid for picking one date.
 *
 * The first day of the week, month names and reading direction follow the
 * locale; `isDateUnavailable` greys out individual days without disabling the
 * whole control. `visibleDuration={{ months: n }}` lays n months side by side.
 */
export const Calendar = forwardRef(function Calendar<T extends DateValue>(
  { errorMessage, className, ...rest }: CalendarProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaCalendar {...rest} ref={ref} className={cn('dhk-calendar', className)}>
      <Header />
      <Grids months={rest.visibleDuration?.months ?? 1} />
      {hasFieldMessage(errorMessage) && (
        <Text slot="errorMessage" className="dhk-calendar__error">{errorMessage}</Text>
      )}
    </AriaCalendar>
  );
}) as <T extends DateValue>(props: CalendarProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;

export interface RangeCalendarProps<T extends DateValue>
  extends Omit<AriaRangeCalendarProps<T>, 'children' | 'className'> {
  /** Shown under the grid. Pair it with `isInvalid`. */
  errorMessage?: ReactNode;
  className?: string;
}

/** Two-ended selection. The ends take the accent; the span between is filled flat. */
export const RangeCalendar = forwardRef(function RangeCalendar<T extends DateValue>(
  { errorMessage, className, ...rest }: RangeCalendarProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaRangeCalendar {...rest} ref={ref} className={cn('dhk-calendar', 'dhk-calendar--range', className)}>
      <Header />
      <Grids months={rest.visibleDuration?.months ?? 1} />
      {hasFieldMessage(errorMessage) && (
        <Text slot="errorMessage" className="dhk-calendar__error">{errorMessage}</Text>
      )}
    </AriaRangeCalendar>
  );
}) as <T extends DateValue>(props: RangeCalendarProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null;
