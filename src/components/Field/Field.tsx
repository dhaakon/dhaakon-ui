'use client';

import {
  Children, createContext, forwardRef, isValidElement, useContext, useId,
  type HTMLAttributes, type ReactNode,
} from 'react';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';

/** What `<Field>` hands to the control inside it. */
export interface FieldContextValue {
  /** The id the label points at; put it on the control. */
  id: string;
  /** Id of the description, when one is shown. */
  descriptionId?: string;
  /** Id of the error message, when one is shown. */
  errorId?: string;
  isInvalid: boolean;
  isRequired: boolean;
}
const Ctx = createContext<FieldContextValue | null>(null);

/** Access the enclosing `<Field>` wiring from a custom control. */
export function useField(): FieldContextValue | null {
  return useContext(Ctx);
}

export interface FieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'children'> {
  label?: ReactNode;
  /** Helper text shown below the control. Hidden while an error is shown. */
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  /** Marks the label and makes the control `required`. */
  isRequired?: boolean;
  children: ReactNode;
  /** Override the generated id shared by label + control. It goes on the control, not the wrapper. */
  id?: string;
}

/**
 * Labelled form row. Wires `htmlFor` / `id` / `aria-describedby` /
 * `aria-invalid` to a single child control (Input, Textarea, or your own
 * through `useField`). The React Aria fields — Select, NumberField,
 * DatePicker and the rest — label themselves; do not wrap them in a Field.
 */
export const Field = forwardRef<HTMLDivElement, FieldProps>(function Field(
  { label, description, errorMessage, isRequired, className, children, id: idProp, ...rest },
  ref,
) {
  const auto = useId();
  const controls = Children.toArray(children);
  const child = controls.length === 1 ? controls[0] : null;
  const childId = isValidElement<{ id?: string }>(child) ? child.props.id : undefined;
  const id = idProp ?? childId ?? auto;
  const help = description;
  const problem = errorMessage;
  const hasError = hasFieldMessage(problem);
  const hasHelp = hasFieldMessage(help) && !hasError;
  const descriptionId = hasHelp ? `${id}-hint` : undefined;
  const errorId = hasError ? `${id}-error` : undefined;

  return (
    <Ctx.Provider value={{ id, descriptionId, errorId, isInvalid: hasError, isRequired: !!isRequired }}>
      <div {...rest} ref={ref} className={cn('dhk-field', className)}>
        {label != null && (
          <label className="dhk-label" htmlFor={id}>
            {label}
            {isRequired && <span className="dhk-label__req" aria-hidden>*</span>}
          </label>
        )}
        {children}
        {hasHelp && <p className="dhk-field__hint" id={descriptionId}>{help}</p>}
        {hasError && (
          <p className="dhk-field__error" id={errorId} role="alert">{problem}</p>
        )}
      </div>
    </Ctx.Provider>
  );
});
