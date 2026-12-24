'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The box a table wider than its place scrolls in. Not part of the public API.
 *
 * Nothing in a plain table takes focus, so without a tab stop of its own the
 * hidden columns are out of reach from the keyboard. It gets one, and the name
 * of the table, only while there is something to scroll.
 *
 * A module apart, so that `Table` itself still renders on the server, where its
 * `cell` functions can stay.
 */
export function TableScroll({ label, labelledBy, children }: { label?: string; labelledBy?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box?.firstElementChild) return;
    const observer = new ResizeObserver(() => setScrolls(box.scrollWidth > box.clientWidth));
    observer.observe(box);
    observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  const isNamed = label != null || labelledBy != null;
  return (
    <div
      ref={ref}
      className="dhk-table-wrap"
      {...(scrolls && { tabIndex: 0 })}
      {...(scrolls && isNamed && { role: 'region', 'aria-label': label, 'aria-labelledby': labelledBy })}
    >
      {children}
    </div>
  );
}
