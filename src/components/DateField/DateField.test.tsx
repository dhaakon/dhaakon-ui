import { createRef } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { parseDate, Time } from '@internationalized/date';
import { DateField, TimeField } from './DateField';
import { DatePicker, DateRangePicker } from '../DatePicker/DatePicker';

describe('DateField and TimeField', () => {
  it('put invalid and disabled state on the bordered box, not only on a child of it', () => {
    // The box used to be a plain <div>: its hover, focus, invalid and disabled
    // rules could never match, so an invalid date kept a neutral border.
    const { container, rerender } = render(<DateField label="Start" errorMessage="Too early" defaultValue={parseDate('2026-09-01')} />);
    const box = () => container.querySelector('.dhk-datefield__box')!;
    expect(box()).toHaveAttribute('data-invalid', 'true');
    expect(box()).toHaveAttribute('role', 'group');
    rerender(<DateField label="Start" isDisabled defaultValue={parseDate('2026-09-01')} />);
    expect(box()).toHaveAttribute('data-disabled', 'true');
    rerender(<TimeField label="Opens" isInvalid defaultValue={new Time(9, 30)} />);
    expect(box()).toHaveAttribute('data-invalid', 'true');
  });

  it('reports focus within the box when a segment is focused', async () => {
    const user = userEvent.setup();
    const { container } = render(<DateField label="Start" defaultValue={parseDate('2026-09-01')} />);
    await user.tab();
    expect(container.querySelector('.dhk-datefield__box')).toHaveAttribute('data-focus-within', 'true');
  });

  it('edits by keyboard, submits an ISO date and forwards refs', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(<form aria-label="Plan"><DateField ref={ref} label="Start" name="start" defaultValue={parseDate('2026-09-01')} onChange={onChange} isRequired /></form>);
    expect(ref.current).toHaveClass('dhk-datefield');
    expect(ref.current!.querySelector('.dhk-label__req')).toHaveTextContent('*');
    await user.tab();
    await user.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenLastCalledWith(parseDate('2026-10-01'));
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('start')).toBe('2026-10-01');
  });
});

describe('DatePicker', () => {
  it('opens its calendar from the keyboard, picks a day and returns focus to the button', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker label="Deploy on" defaultValue={parseDate('2026-09-01')} onChange={onChange} />);
    const button = screen.getByRole('button', { name: 'Calendar Deploy on' });
    button.focus();
    await user.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('grid')).toHaveAccessibleName(/September 2026/);
    await user.keyboard('{ArrowRight}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(parseDate('2026-09-02'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
  });

  it('closes on Escape without changing the value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker label="Deploy on" defaultValue={parseDate('2026-09-01')} onChange={onChange} />);
    const button = screen.getByRole('button', { name: /Calendar/ });
    await user.click(button);
    await screen.findByRole('dialog');
    await user.keyboard('{ArrowRight}{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(button).toHaveFocus());
  });

  it('keeps both ends of a range and the calendar button inside one labelled group', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <DateRangePicker ref={ref} label="Window" defaultValue={{ start: parseDate('2026-09-08'), end: parseDate('2026-09-12') }} errorMessage="Overlaps a freeze" />,
    );
    expect(ref.current).toHaveClass('dhk-datefield');
    const group = screen.getByRole('group', { name: 'Window' });
    expect(group).toHaveClass('dhk-datefield__box');
    expect(group).toHaveAttribute('data-invalid', 'true');
    // The two inputs wrap together; the button stays outside the wrapping part.
    const inputs = container.querySelector('.dhk-daterange__inputs')!;
    expect(inputs.querySelectorAll('.dhk-dateinput')).toHaveLength(2);
    expect(inputs.querySelector('button')).toBeNull();
    expect(within(group).getByRole('button', { name: /Calendar/ })).toBeInTheDocument();
  });
});
