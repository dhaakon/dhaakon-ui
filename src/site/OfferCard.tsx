import { forwardRef, type AnchorHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { CtaLink } from './CtaLink';

export interface OfferCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  index: ReactNode;
  title: ReactNode;
  /** Small caps line above/below the title — "Capability Program". */
  subtitle?: ReactNode;
  description?: ReactNode;
  /** `+`-prefixed inclusion lines. */
  includes?: readonly ReactNode[];
  /** The call to action. Anything else an `<a>` takes (`target`, `rel`, `onClick`) is passed to the link. */
  cta?: { label: ReactNode; href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href'>;
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** An engagement option — `[ 01 ] Diagnostic & Keynote`, `+` list, CTA. */
export const OfferCard = forwardRef<HTMLDivElement, OfferCardProps>(function OfferCard({
  index,
  title,
  subtitle,
  description,
  includes = [],
  cta,
  headingLevel = 3,
  className,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h3';
  const { label: ctaLabel, ...ctaLink } = cta ?? { label: null, href: '' };
  return (
    <div ref={ref} className={cn('dhk-offercard', className)} {...rest}>
      <div className="dhk-sectionmarker">
        <span className="dhk-sectionmarker__index">{index}</span>
      </div>
      <Heading className="dhk-offercard__title">{title}</Heading>
      {subtitle != null && <div className="dhk-offercard__subtitle">{subtitle}</div>}
      {description != null && <p className="dhk-offercard__desc">{description}</p>}
      {includes.length > 0 && (
        <ul className="dhk-offercard__includes">
          {includes.map((it, i) => (
            <li key={i}>
              <span>{it}</span>
            </li>
          ))}
        </ul>
      )}
      {cta && <CtaLink {...ctaLink}>{ctaLabel}</CtaLink>}
    </div>
  );
});
