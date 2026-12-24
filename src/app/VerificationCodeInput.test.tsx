import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Field } from '../components/Field/Field';
import { VerificationCodeInput } from './VerificationCodeInput';

describe('VerificationCodeInput', () => {
  it('provides one named native OTP input and completes only changed codes', async () => {
    const user = userEvent.setup();
    const complete = vi.fn();
    render(<VerificationCodeInput onComplete={complete} />);
    const input = screen.getByRole('textbox', { name: 'Verification code' });
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    await user.type(input, '123456');
    expect(complete).toHaveBeenCalledExactlyOnceWith('123456');
    await user.paste('123456');
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('supports native middle edits, clearing and full-code paste over a partial value', async () => {
    const user = userEvent.setup();
    render(<VerificationCodeInput defaultValue="123456" />);
    const input = screen.getByRole('textbox');
    await user.click(input);
    (input as HTMLInputElement).setSelectionRange(2, 3);
    await user.keyboard('9');
    expect(input).toHaveValue('129456');
    await user.clear(input);
    expect(input).toHaveValue('');
    await user.type(input, '12');
    await user.paste('654 321');
    expect(input).toHaveValue('654321');
  });

  it('preserves controlled ownership and associates errors', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(<VerificationCodeInput value="12" onChange={change} errorMessage="Code expired" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAccessibleDescription('Code expired');
    await user.type(input, '3');
    expect(change).toHaveBeenCalledWith('123');
    expect(input).toHaveValue('12');
    rerender(<VerificationCodeInput value="" isDisabled />);
    expect(input).toHaveValue('');
    expect(input).toBeDisabled();
  });

  it('takes its label, hint, error and required state from an enclosing Field', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Field label="Sign-in code" description="Sent to your phone." isRequired><VerificationCodeInput /></Field>);
    const input = screen.getByLabelText(/Sign-in code/);
    expect(input).toBe(screen.getByRole('textbox'));
    expect(input).toHaveAccessibleDescription('Sent to your phone.');
    expect(input).toBeRequired();
    await user.click(screen.getByText('Sign-in code'));
    expect(input).toHaveFocus();
    rerender(<Field label="Sign-in code" errorMessage="That code has expired." isRequired><VerificationCodeInput /></Field>);
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('That code has expired.');
  });

  it('submits with a form, forwards its ref to the input and keeps consumer attributes', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    const { container } = render(<form><VerificationCodeInput ref={ref} name="otp" id="otp" data-testid="code" className="mine" /></form>);
    expect(ref.current).toBe(screen.getByRole('textbox'));
    expect(ref.current).toHaveAttribute('id', 'otp');
    expect(screen.getByTestId('code')).toHaveClass('dhk-codeinput', 'mine');
    await user.type(screen.getByRole('textbox'), '2468');
    expect(new FormData(container.querySelector('form')!).get('otp')).toBe('2468');
    ref.current?.blur();
    ref.current?.focus();
    expect(container.querySelector('[data-active]')).not.toBeNull();
  });

  it('ignores letters, also when they are typed over a selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<VerificationCodeInput defaultValue="123456" onChange={onChange} />);
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Verification code' });
    await user.click(input);
    input.setSelectionRange(0, 6);
    await user.keyboard('a');
    expect(input).toHaveValue('123456');
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 6]);
    expect(onChange).not.toHaveBeenCalled();
    // A digit over the same selection replaces it, and deleting still works.
    await user.keyboard('7');
    expect(input).toHaveValue('7');
    await user.keyboard('{Backspace}');
    expect(input).toHaveValue('');
  });

  it('ignores letters that are being composed, which cannot be refused beforehand', () => {
    const onChange = vi.fn();
    render(<VerificationCodeInput defaultValue="123456" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Verification code' });
    fireEvent.input(input, { target: { value: 'ん' }, data: 'ん', inputType: 'insertCompositionText', isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('123456');
  });
});
