import { useCallback, useState } from 'react';

/** For overlays with no trigger to look up: where focus could return to when each one opened. */
const trails = new WeakMap<Element, readonly HTMLElement[]>();

/**
 * Where focus can go back to: the element that has it now and then, when that one sits in a popup that may be
 * gone by the time it is needed (a menu item, a command), whatever opened the popup, and so on outwards.
 */
export function focusTrail(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  const trail: HTMLElement[] = [];
  let element: Element | null | undefined = document.activeElement;
  while (element instanceof HTMLElement && element !== document.body && !trail.includes(element)) {
    trail.push(element);
    const popup: Element | null = element.closest('dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]');
    if (!popup) break;
    const known = trails.get(popup);
    if (known) return [...trail, ...known];
    element = popup.id
      ? Array.from(document.querySelectorAll('[aria-controls]')).find((node) => node.getAttribute('aria-controls')?.split(/\s+/).includes(popup.id))
      : null;
  }
  return trail;
}

/**
 * What `capture` returned in the render in which `isOpen` last became true, or null while closed. Taken while
 * rendering, because an effect is too late: by then `autoFocus` has moved focus into the overlay and the menu the
 * user came from has been removed.
 */
export function useAtOpening<T>(isOpen: boolean, capture: () => T): T | null {
  const [seen, setSeen] = useState<{ isOpen: boolean; value: T | null }>({ isOpen: false, value: null });
  if (seen.isOpen === isOpen) return seen.value;
  const next = { isOpen, value: isOpen ? capture() : null };
  setSeen(next);
  return next.value;
}

/** Lets an overlay opened from inside `overlay` find its way out once `overlay` is gone. */
export function rememberTrail(overlay: Element, trail: readonly HTMLElement[]): void {
  trails.set(overlay, trail);
}

/** A ref for the `role="dialog"` element of an overlay driven by `isOpen`. One with a trigger is found through the trigger. */
export function useTrailRef(isOpen: boolean): (overlay: Element | null) => void {
  const trail = useAtOpening(isOpen, focusTrail);
  return useCallback((overlay) => {
    if (overlay && trail?.length) rememberTrail(overlay, trail);
  }, [trail]);
}

/** Focus the first element of the trail that can still take it. */
export function returnFocus(trail: readonly HTMLElement[]): void {
  for (const element of trail) {
    if (!element.isConnected) continue;
    element.focus({ preventScroll: true });
    if (document.activeElement === element) return;
  }
}
