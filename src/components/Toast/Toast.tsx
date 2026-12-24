'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { XIcon } from '../../lib/icons';

export type ToastTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';

export interface ToastOptions {
  title: ReactNode;
  description?: ReactNode;
  tone?: ToastTone;
  /**
   * Auto-dismiss after N ms on screen. `0` keeps it until dismissed. Default
   * 5000. The clock stops while the pointer or focus is on a toast, while the
   * tab is hidden, and while the toast is still waiting behind the `limit`.
   */
  duration?: number;
}

interface ToastRecord extends ToastOptions {
  id: string;
}

interface ToastTimer {
  remaining: number;
  started: number;
  handle?: ReturnType<typeof setTimeout>;
}

export interface ToastApi {
  /** Queue a toast. Returns its id, for `dismiss`. */
  toast: (opts: ToastOptions) => string;
  dismiss: (id: string) => void;
}

export interface ToastProviderProps {
  children: ReactNode;
  /** Most toasts on screen at once; later ones wait their turn. Default 5. */
  limit?: number;
  /** Accessible name of the region. Default "Notifications". */
  label?: string;
  /** Wording of each toast's close button, read before its title. Default "Dismiss". */
  closeLabel?: string;
}

const Ctx = createContext<ToastApi | null>(null);
const LayerCtx = createContext<((el: HTMLElement) => () => void) | null>(null);

/**
 * Internal. While `active`, the toast region is rendered inside `el`.
 *
 * A native modal `<dialog>` puts everything outside itself under the top
 * layer and makes it inert, so a toast raised while one is open could be
 * neither seen clearly, clicked, nor announced. `Dialog` lends the region a
 * place inside itself for as long as it is open.
 */
export function useToastLayer(el: HTMLElement | null, active: boolean): void {
  const register = useContext(LayerCtx);
  useEffect(() => {
    if (!register || !el || !active) return;
    return register(el);
  }, [register, el, active]);
}

/** Queue a toast from anywhere under `<ToastProvider>` / `<DhaakonProvider>`. */
export function useToast(): ToastApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast() must be used inside <ToastProvider>');
  return ctx;
}

/**
 * Hosts the notification region. A provider nested inside another one (a
 * themed `<DhaakonProvider>` inside the app's, say) joins the outer region
 * instead of stacking a second one on the same corner of the screen.
 */
export function ToastProvider(props: ToastProviderProps) {
  return useContext(Ctx) ? <>{props.children}</> : <ToastHost {...props} />;
}

function ToastHost({ children, limit = 5, label = 'Notifications', closeLabel = 'Dismiss' }: ToastProviderProps) {
  const [items, setItems] = useState<ToastRecord[]>([]);
  const timers = useRef(new Map<string, ToastTimer>());
  const paused = useRef(new Set<string>());
  const serial = useRef(0);
  const prefix = useId();
  const mounted = useRef(true);
  const region = useRef<HTMLDivElement>(null);
  /** Where focus was before it entered the region, to hand it back. */
  const origin = useRef<HTMLElement | null>(null);
  /** Set when a toast holding focus is dismissed: the toast to focus next, else where to return. */
  const refocus = useRef<{ id?: string; origin: HTMLElement | null } | null>(null);
  const shown = useMemo(() => items.slice(0, Math.max(1, limit)), [items, limit]);
  // Top-layer surfaces that are open, oldest first; the newest hosts the region.
  const [layers, setLayers] = useState<HTMLElement[]>([]);
  const host = layers[layers.length - 1] ?? null;
  const lastHost = useRef(host);
  const registerLayer = useCallback((el: HTMLElement) => {
    setLayers((list) => [...list, el]);
    return () => setLayers((list) => list.filter((entry) => entry !== el));
  }, []);

  const dismiss = useCallback((id: string) => {
    setItems((list) => list.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer?.handle !== undefined) clearTimeout(timer.handle);
    timers.current.delete(id);
  }, []);

  const resume = useCallback((reason: string) => {
    paused.current.delete(reason);
    if (paused.current.size || !mounted.current) return;
    for (const [id, timer] of timers.current) {
      if (timer.handle !== undefined) continue;
      timer.started = Date.now();
      timer.handle = setTimeout(() => dismiss(id), timer.remaining);
    }
  }, [dismiss]);

  const pause = useCallback((reason: string) => {
    paused.current.add(reason);
    for (const timer of timers.current.values()) {
      if (timer.handle === undefined) continue;
      clearTimeout(timer.handle);
      timer.handle = undefined;
      timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.started));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const visibility = () => document.hidden ? pause('hidden') : resume('hidden');
    document.addEventListener('visibilitychange', visibility);
    resume('unmounted');
    visibility();
    return () => {
      mounted.current = false;
      document.removeEventListener('visibilitychange', visibility);
      pause('unmounted');
    };
  }, [pause, resume]);

  // Runs whenever the toasts on screen change.
  useEffect(() => {
    const el = region.current;
    const ids = new Set(shown.map((t) => t.id));

    // A toast removed under the pointer, or while it held focus, never sends
    // the mouseleave/blur that would lift its pause. Left alone, no later
    // toast would ever time out.
    // Moving the region to another host replaces every toast element the same way.
    const moved = lastHost.current !== host;
    lastHost.current = host;
    for (const reason of paused.current) {
      if (reason.startsWith('hover:') && (moved || !ids.has(reason.slice(6)))) paused.current.delete(reason);
    }
    const target = refocus.current;
    refocus.current = null;
    if (target && el && !el.contains(document.activeElement)) {
      const next = target.id == null ? null : el.querySelector<HTMLElement>(`[data-toast="${target.id}"] .dhk-toast__close`);
      if (next) {
        origin.current = target.origin;
        next.focus();
      } else if (target.origin?.isConnected) target.origin.focus();
    }
    if (!el?.contains(document.activeElement)) paused.current.delete('focus');

    // A toast's clock starts when it reaches the screen, not when it is queued.
    for (const t of shown) {
      if (timers.current.has(t.id)) continue;
      const duration = t.duration ?? 5000;
      if (Number.isFinite(duration) && duration > 0) {
        timers.current.set(t.id, { remaining: duration, started: Date.now() });
      }
    }
    resume('sync');
  }, [shown, host, resume]);

  const toast = useCallback(
    (opts: ToastOptions) => {
      const id = `${prefix}-toast-${++serial.current}`;
      if (!mounted.current) return id;
      setItems((list) => [...list, { ...opts, id }]);
      return id;
    },
    [prefix],
  );

  /** The close button: dismiss, and keep keyboard focus somewhere sensible. */
  const close = (id: string) => {
    if (region.current?.contains(document.activeElement)) {
      const index = shown.findIndex((t) => t.id === id);
      const neighbour = shown[index + 1] ?? shown[index - 1];
      // Read now: removing the focused button may or may not send a blur first.
      refocus.current = { id: neighbour?.id, origin: origin.current };
    }
    dismiss(id);
  };

  const api = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  const toaster = (
    <div
      ref={region}
      className="dhk-toaster"
      role="region"
      aria-label={label}
      aria-live="polite"
      aria-relevant="additions text"
      // React Aria's marker for "this floats above overlays": an open Modal,
      // Drawer or Popover then leaves the region out of what it makes inert,
      // and a press on a toast is not a press outside the overlay.
      data-react-aria-top-layer="true"
      onFocus={(event) => {
        // Focus arriving from nowhere is this component refocusing after a
        // dismissal; the place to return to is still the one recorded.
        const from = event.relatedTarget as HTMLElement | null;
        if (from && !event.currentTarget.contains(from)) origin.current = from;
        pause('focus');
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        origin.current = null;
        resume('focus');
      }}
    >
      {shown.map((t) => (
        <div
          key={t.id}
          className="dhk-toast"
          data-toast={t.id}
          data-tone={t.tone ?? 'neutral'}
          aria-atomic="true"
          // Per toast, so that the pause can be lifted when this toast goes away.
          onMouseEnter={() => pause(`hover:${t.id}`)}
          onMouseLeave={() => resume(`hover:${t.id}`)}
        >
          <div className="dhk-toast__title" id={`${t.id}-title`}>{t.title}</div>
          <button
            type="button"
            className="dhk-toast__close"
            id={`${t.id}-close`}
            aria-label={closeLabel}
            // "Dismiss Run saved": with several toasts up, each button says which.
            aria-labelledby={`${t.id}-close ${t.id}-title`}
            onClick={() => close(t.id)}
          >
            <XIcon />
          </button>
          {t.description != null && <div className="dhk-toast__desc">{t.description}</div>}
        </div>
      ))}
    </div>
  );

  return (
    <Ctx.Provider value={api}>
      <LayerCtx.Provider value={registerLayer}>
        {children}
        {host ? createPortal(toaster, host) : toaster}
      </LayerCtx.Provider>
    </Ctx.Provider>
  );
}
