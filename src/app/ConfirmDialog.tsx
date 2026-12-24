'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Modal } from '../components/Modal/Modal';
import { Button } from '../components/Button/Button';
import { Field } from '../components/Field/Field';
import { Input } from '../components/Input/Input';
import { Alert } from '../components/Alert/Alert';
import { useAtOpening } from '../lib/focusTrail';

export interface ConfirmDialogProps {
  trigger?: ReactNode;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Extra warning shown above the confirm control. */
  warning?: ReactNode;
  /** Heading of the warning. Default "This cannot be undone" — reword it when that is not the risk. */
  warningTitle?: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  /**
   * Runs the action. Return a promise to keep the dialog open, with the confirm
   * button pending, until it settles: resolved closes the dialog, rejected
   * leaves it open so the failure can be shown and the action retried. Cancelling
   * meanwhile closes it at once; the action runs on, and settling then does
   * nothing to a dialog that has been opened again since.
   */
  onConfirm?: () => void | Promise<unknown>;
  /**
   * Require this exact string to be typed before confirming. Use for
   * irreversible actions — deleting a team, dropping a volume.
   */
  confirmText?: string;
  destructive?: boolean;
}

/**
 * A confirmation modal, optionally gated on typing an exact phrase.
 *
 * `confirmText` is the difference between "are you sure?" — which people click
 * through without reading — and an action they have to demonstrate intent for.
 * Reserve it for things that cannot be undone. The phrase is asked for afresh
 * every time the dialog opens, and Enter in the phrase field confirms.
 */
export function ConfirmDialog({
  trigger,
  isOpen,
  onOpenChange,
  title,
  description,
  warning,
  warningTitle = 'This cannot be undone',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  confirmText,
  destructive = true,
}: ConfirmDialogProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = isOpen ?? ownOpen;
  function setOpen(next: boolean) {
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  // The typed phrase and a running confirmation belong to one opening: a new
  // object each time, and `null` once closed, also while the dialog animates out.
  const opening = useAtOpening(open, () => ({}));
  const [typedIn, setTypedIn] = useState<{ opening: object | null; text: string }>({ opening: null, text: '' });
  const [pendingIn, setPendingIn] = useState<object | null>(null);
  const typed = typedIn.opening === opening ? typedIn.text : '';
  const pending = opening != null && pendingIn === opening;
  const locked = confirmText != null && typed !== confirmText;

  const latest = useRef<object | null>(null);
  useEffect(() => {
    latest.current = opening;
    return () => { latest.current = null; };
  }, [opening]);

  async function confirm() {
    if (!opening || locked || pending) return;
    const result = onConfirm?.();
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      setPendingIn(opening);
      let confirmed = true;
      try {
        await result;
      } catch {
        confirmed = false;
      }
      // Closed while this ran. What is open by now is another question.
      if (latest.current !== opening) return;
      setPendingIn(null);
      if (!confirmed) return;
    }
    setOpen(false);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void confirm();
  }

  return (
    <Modal
      role="alertdialog"
      isDismissable={false}
      trigger={trigger}
      isOpen={open}
      onOpenChange={setOpen}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={() => setOpen(false)}>{cancelLabel}</Button>
          <Button
            variant={destructive ? 'accent' : 'primary'}
            disabled={locked}
            isPending={pending}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {warning != null || confirmText != null ? (
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 'var(--dhk-space-4)' }}>
          {warning != null && <Alert tone="danger" title={warningTitle}>{warning}</Alert>}
          {confirmText != null && (
            <Field label={<>Type <code className="dhk-mono">{confirmText}</code> to confirm</>}>
              <Input
                mono
                value={typed}
                onChange={(e) => setTypedIn({ opening, text: e.target.value })}
                placeholder={confirmText}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </Field>
          )}
        </form>
      ) : undefined}
    </Modal>
  );
}
