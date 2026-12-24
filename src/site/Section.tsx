import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Marker, type GlyphName } from './Marker';

export interface SectionMarkerProps extends HTMLAttributes<HTMLDivElement> {
  /** Section number — "01", "02"… Rendered inside `[ ]`. */
  index: ReactNode;
  label: ReactNode;
  /** Trailing glyph. Default `arrow-se` (↘), as on dhaakon.com. */
  glyph?: GlyphName | null;
}

/** `[ 01 ] The approach ↘` */
export const SectionMarker = forwardRef<HTMLDivElement, SectionMarkerProps>(function SectionMarker({ index, label, glyph = 'arrow-se', className, ...rest }, ref) {
  return (
    <div ref={ref} className={cn('dhk-sectionmarker', className)} {...rest}>
      <span className="dhk-sectionmarker__index">{index}</span>
      <span>{label}</span>
      {glyph && <Marker glyph={glyph} />}
    </div>
  );
});

export interface SectionIntroProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  index?: ReactNode;
  eyebrow?: ReactNode;
  markerGlyph?: GlyphName | null;
  /** Large statement line. */
  title: ReactNode;
  /** Serif line under the title. */
  subtitle?: ReactNode;
  /** Body paragraph. */
  lead?: ReactNode;
  /** Level of the title heading. Default 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** Marker → statement → serif subtitle → lead paragraph. The section opener. */
export const SectionIntro = forwardRef<HTMLDivElement, SectionIntroProps>(function SectionIntro({
  index,
  eyebrow,
  markerGlyph,
  title,
  subtitle,
  lead,
  headingLevel = 2,
  className,
  children,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h2';
  return (
    <div ref={ref} className={cn('dhk-sectionintro', className)} {...rest}>
      {(index != null || eyebrow != null) && (
        <SectionMarker index={index ?? ''} label={eyebrow ?? ''} glyph={markerGlyph} />
      )}
      <Heading className="dhk-sectionintro__title">{title}</Heading>
      {subtitle != null && <p className="dhk-sectionintro__subtitle">{subtitle}</p>}
      {lead != null && <p className="dhk-sectionintro__lead">{lead}</p>}
      {children}
    </div>
  );
});
