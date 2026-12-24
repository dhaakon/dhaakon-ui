import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchField } from './SearchField';
import { NumberField } from '../NumberField/NumberField';

describe('SearchField', () => {
  it('shows native validation and explicit error messages, like the other fields', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<form><SearchField label="Find" name="q" isRequired /><button type="submit">Go</button></form>);
    const input = screen.getByRole('searchbox', { name: /Find/ });
    await user.click(screen.getByRole('button', { name: 'Go' }));
    // The field turned invalid but had nowhere to say why.
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(/Constraints not satisfied/);
    rerender(<SearchField label="Find" description="Name or id" errorMessage="No such container" />);
    const explicit = screen.getByRole('searchbox', { name: 'Find' });
    expect(explicit).toHaveAttribute('aria-invalid', 'true');
    expect(explicit).toHaveAccessibleDescription('No such container');
    expect(screen.queryByText('Name or id')).not.toBeInTheDocument();
  });

  it('reports hover, invalid and disabled state on the box the stylesheet draws', () => {
    const { container, rerender } = render(<SearchField label="Find" isInvalid />);
    const box = () => container.querySelector('.dhk-searchfield__box')!;
    expect(box()).toHaveAttribute('data-invalid', 'true');
    // It is a styling hook, not a second landmark around the input.
    expect(box()).toHaveAttribute('role', 'presentation');
    rerender(<SearchField label="Find" isDisabled defaultValue="postgres" />);
    expect(box()).toHaveAttribute('data-disabled', 'true');
    expect(screen.getByRole('searchbox')).toBeDisabled();
  });

  it('marks the field empty on its root, which is where the clear button rule looks', async () => {
    const user = userEvent.setup();
    const { container } = render(<SearchField label="Find" defaultValue="postgres" />);
    const root = container.querySelector('.dhk-field')!;
    expect(root).not.toHaveAttribute('data-empty');
    await user.click(screen.getByRole('searchbox'));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(root).toHaveAttribute('data-empty', 'true');
    expect(root.querySelector('.dhk-searchfield__clear')).not.toBeNull();
  });

  it('exposes the input for focusing and the root through ref', async () => {
    const user = userEvent.setup();
    const inputRef = createRef<HTMLInputElement>();
    const ref = createRef<HTMLDivElement>();
    const onSubmit = vi.fn();
    render(<SearchField ref={ref} inputRef={inputRef} label="Find" onSubmit={onSubmit} isRequired />);
    expect(ref.current).toHaveClass('dhk-field');
    expect(ref.current!.querySelector('.dhk-label__req')).toHaveTextContent('*');
    inputRef.current!.focus();
    expect(screen.getByRole('searchbox')).toHaveFocus();
    await user.keyboard('redis{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('redis');
  });
});

describe('NumberField', () => {
  it('exposes its input, marks required and reflects disabled on the box', () => {
    const inputRef = createRef<HTMLInputElement>();
    const ref = createRef<HTMLDivElement>();
    const { container, rerender } = render(<NumberField ref={ref} inputRef={inputRef} label="Replicas" defaultValue={3} isRequired />);
    expect(inputRef.current).toBe(screen.getByRole('textbox', { name: /Replicas/ }));
    expect(ref.current!.querySelector('.dhk-label__req')).toHaveTextContent('*');
    rerender(<NumberField label="Replicas" defaultValue={3} isDisabled />);
    expect(container.querySelector('.dhk-numberfield__box')).toHaveAttribute('data-disabled', 'true');
  });

  it('steps, clamps and submits a plain number', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<form aria-label="Scale"><NumberField label="Replicas" name="replicas" defaultValue={7} minValue={1} maxValue={8} onChange={onChange} /></form>);
    const input = screen.getByRole('textbox', { name: 'Replicas' });
    await user.click(input);
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(onChange).toHaveBeenLastCalledWith(8);
    expect(input).toHaveValue('8');
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('replicas')).toBe('8');
    expect(screen.getByRole('button', { name: 'Increase Replicas', hidden: true })).toBeDisabled();
  });

  it('can hide the steppers without losing the keyboard', async () => {
    const user = userEvent.setup();
    render(<NumberField label="Replicas" defaultValue={2} hideSteppers />);
    expect(screen.queryByRole('button', { hidden: true })).not.toBeInTheDocument();
    await user.click(screen.getByRole('textbox'));
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('textbox')).toHaveValue('1');
  });
});
