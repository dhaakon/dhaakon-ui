import { useCallback, type MutableRefObject, type Ref } from 'react';

/**
 * One ref callback that feeds a component's own ref and the one its consumer
 * forwarded. Stable while both stay the same, so React does not detach and
 * re-attach on every render.
 */
export function useMergedRef<T>(own: MutableRefObject<T | null>, forwarded: Ref<T> | undefined) {
  return useCallback((element: T | null) => {
    own.current = element;
    if (typeof forwarded === 'function') forwarded(element);
    else if (forwarded) (forwarded as MutableRefObject<T | null>).current = element;
  }, [own, forwarded]);
}
