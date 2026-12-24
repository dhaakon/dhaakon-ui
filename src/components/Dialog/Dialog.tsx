'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { UNSAFE_PortalProvider } from 'react-aria/PortalProvider';
import { useIsSSR } from 'react-aria/SSRProvider';
import { useModalOverlay } from 'react-aria/useModalOverlay';
import { cn } from '../../lib/cn';
import { focusTrail, rememberTrail, returnFocus, useAtOpening } from '../../lib/focusTrail';
import { XIcon } from '../../lib/icons';
import { useToastLayer } from '../Toast/Toast';

export interface DialogProps extends Omit<HTMLAttributes<HTMLDialogElement>, 'title' | 'children'> {
  /** Controlled, like `Modal` and `Drawer`. */
  isOpen: boolean;
  /** Called with `false` when Escape, the close button or an outside press asks to close. */
  onOpenChange: (isOpen: boolean) => void;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Footer slot — typically a right-aligned Button row. A function receives `close`. */
  footer?: ReactNode | ((close: () => void) => ReactNode);
  /** Hide the header close button. */
  hideClose?: boolean;
  /** Pressing outside the dialog closes it. Default: true. */
  isDismissable?: boolean;
  /** Accessible name of the close button. Default "Close". */
  closeLabel?: string;
  className?: string;
  /** Accessible name when no visible title is provided. */
  'aria-label'?: string;
}

const useIsomorphicLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * `showModal()` moves focus to the first control it finds, unless one is marked
 * `autofocus`. Something inside may have focus already, from `autoFocus` or a
 * layout effect. Marking it keeps focus where it is; taking focus away and
 * handing it back would run the field's blur handlers.
 */
function showKeepingFocus(dialog: HTMLDialogElement, focused: Element | null) {
  const mark = focused !== null && focused !== dialog && dialog.contains(focused) && !focused.hasAttribute('autofocus');
  if (mark) focused.setAttribute('autofocus', '');
  dialog.showModal();
  if (mark) focused.removeAttribute('autofocus');
}

type ScrollOffset = [box: Element, left: number, top: number];

/** Where the boxes around an element are scrolled to. */
function scrollOffsets(element: Element | null | undefined): ScrollOffset[] {
  const offsets: ScrollOffset[] = [];
  for (let box = element?.parentElement; box; box = box.parentElement) offsets.push([box, box.scrollLeft, box.scrollTop]);
  return offsets;
}

/** The overlays that are open in a dialog's layer. Toasts are shown there too, but Escape is not theirs. */
function openOverlays(host: Element): Element[] {
  return Array.from(host.children).flatMap((child) => {
    if (child.matches('.dhk-portal-host')) return openOverlays(child);
    if (child.matches('.dhk-toaster, [hidden], [data-testid="underlay"]')) return [];
    const root = child.matches('[data-rac]') ? child : (child.querySelector('[data-rac]') ?? child);
    // Not one that is animating out, nor one with another dialog on top: that dialog has the key.
    return root.hasAttribute('data-exiting') || child.querySelector('dialog[open]') ? [] : [root];
  });
}

/**
 * Modal dialog built on the native `<dialog>` element — the platform's focus
 * trap, `Esc` to close, inert background, no portal. Controlled via `isOpen`.
 *
 * The content is mounted while the dialog is open, as in `Modal` and `Drawer`:
 * every opening starts fresh, and `autoFocus` on a field inside is honoured.
 * On closing, focus returns to the element that had it, or to the menu button
 * when that element was an item of a menu that has closed since.
 *
 * Kit overlays opened from inside it (Select, Menu, DatePicker, Tooltip, …)
 * and toasts raised while it is open render into the dialog, so they sit
 * above it instead of behind the top layer, where they would also be inert.
 * Escape closes the overlay first and the dialog on the next press.
 */
export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function Dialog(
  {
    isOpen,
    onOpenChange,
    title,
    description,
    children,
    footer,
    hideClose,
    isDismissable = true,
    closeLabel = 'Close',
    className,
    onClick,
    onKeyDown,
    onPointerDown,
    ...rest
  },
  forwardedRef,
) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const getContainer = useCallback(() => layer, [layer]);
  const [resync, requestResync] = useReducer((n: number) => n + 1, 0);
  const pressBeganOutside = useRef(false);
  /** Closes this component asked for; their `close` events are not the user's doing. */
  const ownCloses = useRef(0);
  const prerendered = useIsSSR();
  /** The page as it was when this opening began; null while closed. */
  const before = useAtOpening(isOpen, () => {
    const trail = focusTrail();
    return { trail, offsets: scrollOffsets(ref.current ?? trail[0]) };
  });
  /** The opening that `showModal()` has been called for. */
  const [shown, setShown] = useState<typeof before>(null);
  /** What had focus when StrictMode's rehearsed unmount closed the dialog. */
  const interrupted = useRef<Element | null>(null);
  /** Boxes around the dialog that something else had made inert. */
  const lifted = useRef<HTMLElement[]>([]);
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const close = () => onOpenChange(false);

  const setRef = useCallback(
    (el: HTMLDialogElement | null) => {
      ref.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [forwardedRef],
  );

  // Another modal, open underneath or closing in this same commit, has made the
  // page around it inert. `autoFocus` runs before `showModal()` lifts the dialog
  // out of that, so until then the boxes around it must be able to hold focus.
  const allowFocus = (marker: HTMLElement | null) => {
    const dialog = marker?.parentElement;
    for (let box = dialog; box; box = box.parentElement) {
      if (!box.inert) continue;
      box.inert = false;
      if (box !== dialog) lifted.current.push(box);
    }
  };

  const show = (el: HTMLDialogElement) => {
    if (before) rememberTrail(el, before.trail);
    showKeepingFocus(el, el.contains(document.activeElement) ? document.activeElement : interrupted.current);
    interrupted.current = null;
    for (const box of lifted.current.splice(0)) box.inert = true;
    // Until now the dialog was in the page. If an ancestor has a transform it
    // was laid out against that, and taking focus there scrolled the page.
    for (const [box, left, top] of before?.offsets ?? []) {
      if (box.scrollLeft !== left) box.scrollLeft = left;
      if (box.scrollTop !== top) box.scrollTop = top;
    }
    // Being an update from a layout effect, this also makes React run the
    // effects of `useModalOverlay` right away, before a modal underneath gets
    // to hide what was just mounted.
    setShown(before);
  };
  // Before paint, and before the parent's own effects look for something to
  // focus. `resync` re-runs this after the browser closed the dialog on its own,
  // so a parent that kept `isOpen` true gets its dialog back.
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!isOpen || !el) return;
    if (el.isConnected && !el.open) show(el);
    // On closing, and when the dialog is unmounted while open: the element would
    // otherwise be removed without ever having been closed.
    return () => {
      if (!el.open) return;
      // StrictMode runs this on a dialog that stays; the effect then reopens it.
      interrupted.current = el.contains(document.activeElement) ? document.activeElement : null;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a counter, not a node
      ownCloses.current++;
      el.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- acts on these changes only
  }, [isOpen, resync]);
  // In a portal container that an ancestor attaches in its own layout effect, this is the first chance.
  useEffect(() => {
    const el = ref.current;
    if (isOpen && el && !el.open) show(el);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as above
  }, [isOpen, resync]);

  // The bookkeeping React Aria does for its own modals: the page behind neither
  // scrolls nor responds, and a Modal or Popover underneath knows that there is
  // something on top of it, so a press in here is not a press outside it.
  useModalOverlay(
    { isDismissable: false, isKeyboardDismissDisabled: true },
    { isOpen, setOpen: onOpenChange, open() {}, close, toggle() {}, point: null, setPoint() {} },
    ref,
  );
  // Focus goes back once the page can take it again, which is why this comes
  // after the hook above. The browser would do it on `close()`, but only if
  // nothing inside had focus before `showModal()`, and never to a menu button.
  useEffect(() => {
    const el = ref.current;
    if (!before || !el) return;
    return () => {
      const focused = document.activeElement;
      if (!focused || focused === document.body || el.contains(focused)) returnFocus(before.trail);
    };
  }, [before]);

  // React Aria closes a combo box list or a tooltip on Escape without telling
  // the browser that the key was used, and the browser would close the dialog
  // as well. The listener is on the window because a tooltip stops the event at
  // the document.
  useEffect(() => {
    if (!isOpen || !layer) return;
    const asked = new WeakSet<Element>();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      const inTheWay = openOverlays(layer).filter((overlay) => {
        // It has the key itself, and React Aria answers for it.
        if (overlay.contains(event.target as Node | null)) return false;
        if (overlay.getAttribute('role') !== 'tooltip') return true;
        // One that its owner keeps open is asked once; it must not hold on to Escape for good.
        const first = !asked.has(overlay);
        asked.add(overlay);
        return first;
      });
      if (inTheWay.length > 0) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, layer]);

  // Toasts raised while this dialog is open are shown inside it.
  useToastLayer(layer, isOpen);

  function outside(e: { target: EventTarget; clientX: number; clientY: number }) {
    if (e.target !== ref.current) return false;
    const r = ref.current.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  function onBackdropClick(e: MouseEvent<HTMLDialogElement>) {
    onClick?.(e);
    // A press that began inside (dragging to select text, say) and was
    // released over the backdrop still clicks the dialog; it is not a dismissal.
    if (isDismissable && pressBeganOutside.current && outside(e)) close();
    pressBeganOutside.current = false;
  }

  const isOpening = isOpen && before !== shown && !prerendered;
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape, and a press on its backdrop
    <dialog
      {...rest}
      ref={setRef}
      className={cn('dhk-dialog', className)}
      // For the commit that mounts the content, never in server markup. The
      // first lays the dialog out before it is open, because a field that is not
      // rendered cannot take focus; the second is React Aria's mark for "above
      // the overlays", so that a Modal underneath does not take focus back. Left
      // on, it would also keep overlays in here from closing on an outside press.
      data-opening={isOpening ? '' : undefined}
      data-react-aria-top-layer={isOpening ? '' : undefined}
      aria-labelledby={isOpen && title != null ? titleId : rest['aria-labelledby']}
      aria-describedby={isOpen && description != null ? descriptionId : rest['aria-describedby']}
      onCancel={(e) => {
        // React also delivers these from inside the dialog: from a nested one,
        // or from a file input whose picker was dismissed.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        close();
      }}
      onClose={(e) => {
        if (e.target !== e.currentTarget) return;
        if (ownCloses.current > 0) {
          ownCloses.current--;
          return;
        }
        // The browser closed it without a prop change: a second Escape, or a
        // native form with method="dialog".
        if (!isOpen) return;
        close();
        requestResync();
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key !== 'Escape') return;
        // Escape stops here: a Modal around this dialog would close in its place.
        e.stopPropagation();
        // An overlay in the layer had the key and declined to close; the dialog
        // must not close underneath it.
        if (layer?.contains(e.target as Node)) e.preventDefault();
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        pressBeganOutside.current = outside(e);
      }}
      onClick={onBackdropClick}
    >
      {/* First, because React attaches refs and applies `autoFocus` in document order. */}
      {isOpening && <span hidden ref={allowFocus} />}
      {isOpen && (
        <UNSAFE_PortalProvider getContainer={getContainer}>
          <div className="dhk-dialog__inner">
            {(title != null || description != null || !hideClose) && (
              <div className="dhk-dialog__header">
                <div>
                  {title != null && (
                    <h2 className="dhk-dialog__title" id={titleId}>
                      {title}
                    </h2>
                  )}
                  {description != null && (
                    <p className="dhk-dialog__desc" id={descriptionId}>
                      {description}
                    </p>
                  )}
                </div>
                {!hideClose && (
                  <button type="button" className="dhk-dialog__close" aria-label={closeLabel} onClick={close}>
                    <XIcon />
                  </button>
                )}
              </div>
            )}
            {children != null && <div className="dhk-dialog__body">{children}</div>}
            {footer != null && (
              <div className="dhk-dialog__footer">{typeof footer === 'function' ? footer(close) : footer}</div>
            )}
          </div>
        </UNSAFE_PortalProvider>
      )}
      {/* Where overlays opened from inside the dialog are portalled. Anywhere
          outside the dialog they would be under the top layer, and inert. */}
      <div ref={setLayer} className="dhk-dialog__layer" />
    </dialog>
  );
});
