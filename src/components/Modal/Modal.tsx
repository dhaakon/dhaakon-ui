'use client';

import { useId, type ReactNode } from 'react';
import {
  DialogTrigger,
  Modal as AriaModal,
  ModalOverlay,
  Dialog as AriaDialog,
  Heading,
  Button as AriaButton,
  type ModalOverlayProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { useTrailRef } from '../../lib/focusTrail';
import { XIcon } from '../../lib/icons';

export interface ModalProps extends Omit<ModalOverlayProps, 'children' | 'className'> {
  /** The control that opens it. Omit when driving `isOpen` yourself. */
  trigger?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Receives a `close` function, so footer buttons can dismiss the modal. */
  footer?: ReactNode | ((close: () => void) => ReactNode);
  hideClose?: boolean;
  /** Accessible name of the close button. Default "Close". */
  closeLabel?: string;
  /**
   * `alertdialog` for a message that interrupts and needs an answer — a
   * destructive confirmation — so assistive technology announces it as one.
   * Default `dialog`.
   */
  role?: 'dialog' | 'alertdialog';
  className?: string;
  /** Accessible name when there is no visible title. */
  'aria-label'?: string;
  /** Or the id of your own heading inside the modal. */
  'aria-labelledby'?: string;
}

/**
 * A modal overlay with entry and exit animations.
 *
 * `Dialog` is the native `<dialog>` and should stay the default — it gets
 * focus trapping and inertness from the platform. Reach for `Modal` when you
 * want a trigger-driven overlay that animates out, which `<dialog>` cannot do
 * without extra work.
 *
 * Open state (`isOpen`, `defaultOpen`, `onOpenChange`) and `isDismissable`
 * mean the same here as on `Dialog` and `Drawer`: Escape and a press outside
 * close it unless told otherwise.
 */
export function Modal({
  trigger,
  title,
  description,
  children,
  footer,
  hideClose,
  closeLabel = 'Close',
  role,
  className,
  isOpen,
  defaultOpen,
  onOpenChange,
  // React Aria's own default is false; the kit's three modal surfaces agree on true.
  isDismissable = true,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...rest
}: ModalProps) {
  const descriptionId = useId();
  const trailRef = useTrailRef(isOpen ?? false);
  // With a trigger, DialogTrigger owns the open state — React Aria warns if
  // the overlay is also handed it. Without one, the overlay is the owner.
  const stateOnTrigger = trigger != null;
  const state = { isOpen, defaultOpen, onOpenChange };

  const body = (
    <ModalOverlay {...rest} {...(stateOnTrigger ? {} : state)} isDismissable={isDismissable} className="dhk-modal-overlay">
      <AriaModal className={cn('dhk-modal', className)}>
        <AriaDialog ref={trailRef} role={role} className="dhk-dialog__inner" aria-label={ariaLabel} aria-labelledby={ariaLabelledby} aria-describedby={description != null ? descriptionId : undefined} style={{ outline: 'none' }}>
          {({ close }) => (
            <>
              {(title != null || description != null || !hideClose) && (
                <div className="dhk-dialog__header">
                  <div>
                    {title != null && <Heading slot="title" className="dhk-dialog__title">{title}</Heading>}
                    {description != null && <p className="dhk-dialog__desc" id={descriptionId}>{description}</p>}
                  </div>
                  {!hideClose && (
                    <AriaButton className="dhk-dialog__close" aria-label={closeLabel} onPress={close}>
                      <XIcon />
                    </AriaButton>
                  )}
                </div>
              )}
              {children != null && <div className="dhk-dialog__body">{children}</div>}
              {footer != null && (
                <div className="dhk-dialog__footer">
                  {typeof footer === 'function' ? footer(close) : footer}
                </div>
              )}
            </>
          )}
        </AriaDialog>
      </AriaModal>
    </ModalOverlay>
  );

  return stateOnTrigger ? (
    <DialogTrigger {...state}>
      {trigger}
      {body}
    </DialogTrigger>
  ) : (
    body
  );
}
