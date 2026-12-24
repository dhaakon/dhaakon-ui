'use client';

import { forwardRef, useEffect, useId, useRef, useState, type ClipboardEvent, type HTMLAttributes } from 'react';
import { useField } from '../components/Field/Field';
import { cn } from '../lib/cn';
import { useMergedRef } from './mergeRefs';

/** An edit made of letters is no edit. Left to the browser, a letter typed over a selection deletes it. */
const bringsNoDigits = (data: string | null | undefined) => !!data && !/\d/.test(data);

export interface VerificationCodeInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Fired when an edit produces a changed, complete code. */
  onComplete?: (value: string) => void;
  /**
   * Accessible name. Defaults to "Verification code"; inside a `<Field>` with a
   * label, the Field's label names the input instead.
   */
  label?: string;
  errorMessage?: string;
  isDisabled?: boolean;
  isRequired?: boolean;
  autoFocus?: boolean;
  /** Form field name, so the code is submitted with its form. */
  name?: string;
  /** Id of the native input. Inside a `<Field>` the Field's id is used when this is omitted. */
  id?: string;
}

/**
 * One native OTP input with presentational cells: autofill, paste, selection,
 * mobile deletion and screen readers all operate on the same string.
 *
 * The ref points at that input. Attributes other than the ones listed go to the
 * wrapper. Inside a `<Field>` it picks up the label, description, error and required state.
 */
export const VerificationCodeInput = forwardRef<HTMLInputElement, VerificationCodeInputProps>(function VerificationCodeInput(
  {
    length = 6,
    value,
    defaultValue = '',
    onChange,
    onComplete,
    label,
    errorMessage,
    isDisabled,
    isRequired,
    autoFocus,
    name,
    id,
    className,
    ...rest
  },
  forwardedRef,
) {
  if (!Number.isInteger(length) || length < 1 || length > 32) {
    throw new RangeError('VerificationCodeInput length must be an integer from 1 to 32.');
  }
  const field = useField();
  const clean = (text: string) => text.replace(/\D/g, '').slice(0, length);
  const [internal, setInternal] = useState(() => clean(defaultValue));
  const code = clean(value ?? internal);
  const [active, setActive] = useState<number | null>(null);
  const ref = useRef<HTMLInputElement | null>(null);
  const setRefs = useMergedRef(ref, forwardedRef);
  const errorId = useId();
  const invalid = !!errorMessage || !!field?.isInvalid;
  const describedBy = [errorMessage ? errorId : undefined, field?.errorId, field?.descriptionId].filter(Boolean).join(' ') || undefined;

  function commit(raw: string) {
    const next = clean(raw);
    if (next === code) return;
    if (value === undefined) setInternal(next);
    onChange?.(next);
    if (next.length === length) onComplete?.(next);
  }

  useEffect(() => {
    const input = ref.current;
    // The browser's own event: React's `onBeforeInput` is another one.
    const refuse = (event: InputEvent) => { if (bringsNoDigits(event.data)) event.preventDefault(); };
    input?.addEventListener('beforeinput', refuse);
    return () => input?.removeEventListener('beforeinput', refuse);
  }, []);

  function updateCaret() {
    setActive(Math.min(ref.current?.selectionStart ?? code.length, length - 1));
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const input = event.currentTarget;
    const digits = event.clipboardData.getData('text').replace(/\D/g, '');
    const start = input.selectionStart ?? code.length;
    const end = input.selectionEnd ?? start;
    // A full code replaces the existing value, including a partially entered code.
    commit(digits.length >= length ? digits : code.slice(0, start) + digits + code.slice(end));
  }

  return (
    <div {...rest} className={cn('dhk-codeinput', className)} data-invalid={invalid ? '' : undefined}>
      <input
        ref={setRefs}
        id={id ?? field?.id}
        name={name}
        className="dhk-codeinput__native"
        value={code}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={length}
        // A Field's <label> names the input; an aria-label would override it.
        aria-label={label ?? (field ? undefined : 'Verification code')}
        aria-describedby={describedBy}
        aria-invalid={invalid ? true : undefined}
        disabled={isDisabled}
        required={isRequired ?? (field?.isRequired || undefined)}
        autoFocus={autoFocus}
        onChange={(event) => {
          // Text being composed cannot be refused beforehand, so it is here.
          if (!bringsNoDigits((event.nativeEvent as InputEvent).data)) commit(event.target.value);
          updateCaret();
        }}
        onPaste={onPaste}
        onSelect={updateCaret}
        onFocus={updateCaret}
        onBlur={() => setActive(null)}
      />
      <div className="dhk-codeinput__boxes" aria-hidden="true">
        {Array.from({ length }, (_, index) => (
          // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- a picture of the input above, which is the control
          <span
            key={index}
            className="dhk-codeinput__box"
            data-active={active === index ? '' : undefined}
            data-disabled={isDisabled ? '' : undefined}
            onMouseDown={(event) => {
              if (isDisabled) return;
              event.preventDefault();
              ref.current?.focus();
              ref.current?.setSelectionRange(Math.min(index, code.length), Math.min(index + 1, code.length));
              setActive(Math.min(index, code.length, length - 1));
            }}
          >
            {code[index] ?? ''}
          </span>
        ))}
      </div>
      {errorMessage && <span id={errorId} className="dhk-control-error" role="alert">{errorMessage}</span>}
    </div>
  );
});
