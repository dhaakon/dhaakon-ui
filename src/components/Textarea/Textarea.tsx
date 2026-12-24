'use client';

import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { useField } from '../Field/Field';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  mono?: boolean;
  /** Marks it invalid by itself. In a `<Field>`, `errorMessage` does that. */
  isInvalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { mono, isInvalid, className, id, required, 'aria-describedby': describedBy, ...rest },
  ref,
) {
  const field = useField();
  const invalid = isInvalid ?? field?.isInvalid ?? false;
  const described = [describedBy, field?.descriptionId, field?.errorId].filter(Boolean).join(' ') || undefined;

  return (
    <textarea
      ref={ref}
      id={field?.id ?? id}
      required={required ?? field?.isRequired}
      aria-invalid={invalid || undefined}
      aria-describedby={described}
      className={cn('dhk-textarea', mono && 'dhk-input--mono', className)}
      {...rest}
    />
  );
});
