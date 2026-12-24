import { createRef } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { parseDate } from '@internationalized/date';
import { I18nProvider } from 'react-aria-components';
import { Calendar, RangeCalendar } from './Calendar';

const LEFT = 'm15 6-6 6 6 6';
const RIGHT = 'm9 6 6 6-6 6';
const chevrons = (root: HTMLElement) => [...root.querySelectorAll('.dhk-calendar__nav path')].map((path) => path.getAttribute('d'));

describe('Calendar', () => {
  it('renders one grid per visible month, matching its heading and paging', async () => {
    const user = userEvent.setup();
    render(<Calendar aria-label="Deploy date" defaultValue={parseDate('2026-09-01')} visibleDuration={{ months: 2 }} />);
    const calendar = screen.getByRole('application');
    // The heading already said "September to October" and Next already moved
    // two months, but only September was drawn.
    expect(within(calendar).getByRole('heading')).toHaveTextContent(/September.*October 2026/);
    const grids = within(calendar).getAllByRole('grid');
    expect(grids).toHaveLength(2);
    expect(grids[0]).toHaveAccessibleName(/September 2026/);
    expect(grids[1]).toHaveAccessibleName(/October 2026/);
    await user.click(within(calendar).getAllByRole('button', { name: 'Next' })[0]);
    expect(within(calendar).getAllByRole('grid')[0]).toHaveAccessibleName(/November 2026/);
  });

  it('keeps a single grid by default, for range calendars too', () => {
    const { rerender, container } = render(<Calendar aria-label="Deploy date" />);
    expect(screen.getAllByRole('grid')).toHaveLength(1);
    expect(container.querySelector('.dhk-calendar__months')).toBeNull();
    rerender(<RangeCalendar aria-label="Window" visibleDuration={{ months: 3 }} />);
    expect(screen.getAllByRole('grid')).toHaveLength(3);
  });

  it('points the navigation arrows outward in both reading directions', () => {
    const ltr = render(<Calendar aria-label="Date" />);
    expect(chevrons(ltr.container)).toEqual([LEFT, RIGHT]);
    ltr.unmount();
    // In RTL "previous" sits on the right; a left chevron there points into the heading.
    const rtl = render(<I18nProvider locale="ar-AE"><Calendar aria-label="Date" /></I18nProvider>);
    expect(chevrons(rtl.container)).toEqual([RIGHT, LEFT]);
  });

  it('selects with the keyboard, reports the value and forwards its ref', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(<Calendar ref={ref} aria-label="Deploy date" defaultValue={parseDate('2026-09-01')} onChange={onChange} />);
    expect(ref.current).toHaveClass('dhk-calendar');
    await user.click(screen.getByRole('button', { name: /September 1, 2026/ }));
    await user.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(parseDate('2026-09-09'));
  });
});
