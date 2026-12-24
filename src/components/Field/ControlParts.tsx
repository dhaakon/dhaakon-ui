import { type ReactNode } from 'react';
import { FieldError, Label, Text } from 'react-aria-components';
import { hasFieldMessage } from '../../lib/fieldMessage';

/**
 * Internal furniture shared by the React Aria form controls, so that a label,
 * its required mark, the description and the error read and behave the same
 * on every one of them. Not part of the public API.
 */

/** The visible label, with the same required mark `<Field isRequired>` draws. */
export function ControlLabel({ children, isRequired }: { children: ReactNode; isRequired?: boolean }) {
  return (
    <Label className="dhk-control-label">
      {children}
      {isRequired && <span className="dhk-label__req" aria-hidden>*</span>}
    </Label>
  );
}

/**
 * Description and error slots. The description steps aside while an explicit
 * error is shown; `FieldError` always renders so native validation messages
 * still appear when no `errorMessage` was given.
 */
export function ControlMessages({ description, errorMessage }: { description?: ReactNode; errorMessage?: ReactNode }) {
  const hasError = hasFieldMessage(errorMessage);
  return (
    <>
      {hasFieldMessage(description) && !hasError && (
        <Text slot="description" className="dhk-control-desc">{description}</Text>
      )}
      <FieldError className="dhk-control-error">{hasError ? errorMessage : undefined}</FieldError>
    </>
  );
}

/** `errorMessage` alone is enough to mark a control invalid; an explicit `isInvalid` wins. */
export function invalidFrom(isInvalid: boolean | undefined, errorMessage: ReactNode): boolean | undefined {
  return isInvalid ?? (hasFieldMessage(errorMessage) ? true : undefined);
}

/** Space-separated id list for `aria-describedby` and friends; `undefined` when empty. */
export function joinIds(...ids: (string | false | null | undefined)[]): string | undefined {
  return ids.filter(Boolean).join(' ') || undefined;
}
