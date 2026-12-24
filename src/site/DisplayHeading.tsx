import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Marker, type GlyphName } from './Marker';

export interface HeadingAnnotation {
  text: ReactNode;
  glyph?: GlyphName;
  /** Position as a percentage of the heading box, from its inline start and its top. */
  x: number;
  y: number;
}

export interface DisplayHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
  /** Floating mono annotations, staggered in — the `AI ↗ · craft ↘ · team ◎` layer. */
  annotations?: readonly HeadingAnnotation[];
  /** Element to render. Default `h1`; pick the level the page outline needs. */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'div' | 'p';
}

/** The oversized Plex display line with scattered marker annotations. */
export const DisplayHeading = forwardRef<HTMLHeadingElement, DisplayHeadingProps>(function DisplayHeading({
  children,
  annotations = [],
  as: Tag = 'h1',
  className,
  ...rest
}, ref) {
  return (
    <Tag ref={ref} className={cn('dhk-displayheading', className)} {...rest}>
      {children}
      {annotations.length > 0 && (
        <span className="dhk-displayheading__annos" aria-hidden>
          {annotations.map((a, i) => (
            <span
              key={i}
              className="dhk-displayheading__anno"
              style={{ ['--_x' as string]: `${a.x}%`, ['--_y' as string]: `${a.y}%`, ['--dhk-anno-delay' as string]: `${i * 90}ms` }}
            >
              {a.text}
              {a.glyph && <Marker glyph={a.glyph} />}
            </span>
          ))}
        </span>
      )}
    </Tag>
  );
});
