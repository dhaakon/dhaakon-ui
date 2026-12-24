import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/** One defect or contract change: what 0.5 did, what 1.0 does, and the thing itself, live. */
export function Exhibit({
  id,
  title,
  was,
  now,
  children,
}: {
  id: string;
  title: string;
  /** Behaviour of 0.5, with the measurement where there is one. */
  was: ReactNode;
  now: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="rel-exhibit" aria-labelledby={id}>
      <h3 id={id} className="rel-exhibit__title">{title}</h3>
      <dl className="rel-exhibit__claims">
        <div>
          <dt>0.5</dt>
          <dd>{was}</dd>
        </div>
        <div>
          <dt>1.0</dt>
          <dd>{now}</dd>
        </div>
      </dl>
      <div className="rel-exhibit__stage">{children}</div>
    </article>
  );
}

/** A labelled half of a side-by-side comparison. */
export function Pane({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rel-pane">
      <p className="rel-pane__label">{label}</p>
      {children}
    </div>
  );
}

/** A value read from the running page, not typed into it. */
export function Readout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="rel-readout">
      <span className="rel-readout__label">{label}</span>
      <span className="rel-readout__value">{children}</span>
    </p>
  );
}

/**
 * Reads something from the rendered DOM under `ref` once it has settled, and
 * again whenever `deps` change. React Aria collections render in two passes,
 * so the read waits two frames.
 */
export function useDomReadout<T extends HTMLElement>(
  read: (root: T) => string,
  deps: readonly unknown[] = [],
): [RefObject<T | null>, string] {
  const ref = useRef<T>(null);
  const [value, setValue] = useState('…');
  const reader = useRef(read);
  reader.current = read;
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        if (ref.current) setValue(reader.current(ref.current));
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `deps` is the caller's list of what the read depends on
  }, deps);
  return [ref, value];
}
