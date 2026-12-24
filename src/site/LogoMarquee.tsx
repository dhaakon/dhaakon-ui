'use client';

import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { cn } from '../lib/cn';
import { Marker } from './Marker';

export interface LogoMarqueeProps extends HTMLAttributes<HTMLDivElement> {
  /** Names to scroll — "Ford", "Meta", "Google"… */
  logos: readonly string[];
  /** Seconds for the list to pass once. Default 40. */
  speed?: number;
  /** Trailing ↗ on each, as on dhaakon.com. Default true. */
  arrow?: boolean;
  /** Name of the pause toggle, which appears when it is focused. Default "Pause scrolling". */
  pauseLabel?: string;
}

/** Enough repeats for one short name in a very wide container, and no more. */
const MAX_COPIES = 48;

/**
 * The infinite client wall. Pauses on hover and from its (focus-revealed)
 * pause button; with reduced motion it is a static, wrapped list instead.
 *
 * The names are one real list. They are repeated as many times as the
 * container needs to stay full, and every repeat is hidden from assistive
 * technology. `aria-label` / `aria-labelledby` name the list.
 */
export const LogoMarquee = forwardRef<HTMLDivElement, LogoMarqueeProps>(function LogoMarquee({
  logos,
  speed = 40,
  arrow = true,
  pauseLabel = 'Pause scrolling',
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}, ref) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLUListElement>(null);
  const [copies, setCopies] = useState(2);
  const [paused, setPaused] = useState(false);
  const signature = logos.join('\u0000');

  useEffect(() => {
    const viewport = viewportRef.current;
    const group = groupRef.current;
    if (!viewport || !group || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const groupWidth = group.getBoundingClientRect().width;
      if (groupWidth <= 0) return;
      // The track shifts by one group per loop, so it must still cover the viewport after that shift.
      setCopies(Math.min(MAX_COPIES, Math.max(2, Math.ceil(viewport.clientWidth / groupWidth) + 1)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(group);
    return () => observer.disconnect();
  }, [signature, arrow]);

  const items = (hidden: boolean) => logos.map((name, i) => {
    const Item = hidden ? 'span' : 'li';
    return (
      <Item className="dhk-marquee__item" key={i}>
        {name}
        {arrow && <Marker glyph="arrow-ne" />}
      </Item>
    );
  });

  return (
    <div
      ref={ref}
      {...rest}
      className={cn('dhk-marquee', className)}
      data-paused={paused ? '' : undefined}
      style={{ ['--dhk-marquee-duration' as string]: `${speed}s`, ['--_copies' as string]: String(copies), ...style }}
    >
      {logos.length > 0 && (
        <button type="button" className="dhk-marquee__toggle" aria-pressed={paused} onClick={() => setPaused((value) => !value)}>
          {pauseLabel}
        </button>
      )}
      <div className="dhk-marquee__viewport" ref={viewportRef}>
        <div className="dhk-marquee__track">
          <ul className="dhk-marquee__group" role="list" ref={groupRef} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
            {items(false)}
          </ul>
          {logos.length > 0 && Array.from({ length: copies - 1 }, (_, copy) => (
            <div className="dhk-marquee__group" aria-hidden="true" key={copy}>
              {items(true)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
