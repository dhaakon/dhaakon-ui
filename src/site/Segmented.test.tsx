import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';
import { Segmented } from './Segmented';

const options = [
  { value: 'make', label: 'Make' },
  { value: 'question', label: 'Question' },
  { value: 'transfer', label: 'Transfer' },
];

describe('Segmented', () => {
  it('is a radio group: one choice of several, with no tab panels implied', () => {
    render(<Segmented aria-label="Perspective" options={options} defaultValue="question" />);
    const group = screen.getByRole('radiogroup', { name: 'Perspective' });
    expect(group).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByRole('radio', { name: /Question/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Make/ })).not.toBeChecked();
  });

  it('stays reachable by keyboard when the value matches no option', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<Segmented aria-label="Perspective" options={options} value="stale" onChange={change} />);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    await user.tab();
    expect(screen.getByRole('radio', { name: /Make/ })).toHaveFocus();
    await user.keyboard(' ');
    expect(change).toHaveBeenCalledWith('make');
  });

  it('moves with all four arrows, Home and End, and mirrors the horizontal pair in right-to-left locales', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Segmented aria-label="Perspective" options={options} />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: /Question/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Question/ })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('radio', { name: /Transfer/ })).toBeChecked();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /Make/ })).toBeChecked();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: /Transfer/ })).toBeChecked();
    await user.keyboard('{Home}');
    expect(screen.getByRole('radio', { name: /Make/ })).toBeChecked();
    unmount();
    render(<I18nProvider locale="he-IL"><Segmented aria-label="Perspective" options={options} /></I18nProvider>);
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: /Question/ })).toBeChecked();
  });

  it('skips disabled options and passes attributes to its root', async () => {
    const user = userEvent.setup();
    render(<Segmented aria-label="Perspective" data-testid="seg" id="perspective" className="mine" options={[options[0], { ...options[1], isDisabled: true }, options[2]]} />);
    expect(screen.getByTestId('seg')).toHaveClass('dhk-segmented', 'mine');
    expect(screen.getByTestId('seg')).toHaveAttribute('id', 'perspective');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /Transfer/ })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /Question/ }));
    expect(screen.getByRole('radio', { name: /Transfer/ })).toBeChecked();
  });

  it('reports a choice only when it changes', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<Segmented aria-label="Perspective" options={options} defaultValue="question" onChange={change} />);
    await user.click(screen.getByRole('radio', { name: /Question/ }));
    await user.keyboard(' {Enter}');
    expect(change).not.toHaveBeenCalled();
    await user.click(screen.getByRole('radio', { name: /Make/ }));
    await user.keyboard('{Home}');
    expect(change.mock.calls).toEqual([['make']]);
  });

  it('leaves key combinations to the browser, such as Alt+← for the previous page', () => {
    const change = vi.fn();
    render(<Segmented aria-label="Perspective" options={options} defaultValue="question" onChange={change} />);
    const radio = screen.getByRole('radio', { name: /Question/ });
    for (const combination of [{ key: 'ArrowLeft', altKey: true }, { key: 'ArrowRight', metaKey: true }, { key: 'Home', ctrlKey: true }]) {
      // `true`: nobody prevented it.
      expect(fireEvent.keyDown(radio, combination)).toBe(true);
    }
    expect(change).not.toHaveBeenCalled();
  });
});
