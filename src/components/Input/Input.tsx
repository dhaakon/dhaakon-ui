'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { useField } from '../Field/Field';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md' | 'lg';
  /** Monospace (IBM Plex Mono) — for ids, tokens, keys. */
  mono?: boolean;
  /** Marks it invalid by itself. In a `<Field>`, `errorMessage` does that. */
  isInvalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', mono, isInvalid, className, id, required, 'aria-describedby': describedBy, ...rest },
  ref,
) {
  const field = useField();
  const invalid = isInvalid ?? field?.isInvalid ?? false;
  const described = [describedBy, field?.descriptionId, field?.errorId].filter(Boolean).join(' ') || undefined;

  return (
    <input
      ref={ref}
      id={field?.id ?? id}
      required={required ?? field?.isRequired}
      aria-invalid={invalid || undefined}
      aria-describedby={described}
      className={cn(
        'dhk-input',
        size !== 'md' && `dhk-input--${size}`,
        mono && 'dhk-input--mono',
        className,
      )}
      {...rest}
    />
  );
});
