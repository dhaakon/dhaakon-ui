import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface ProgramCardProps extends HTMLAttributes<HTMLDivElement> {
  index: number;
  total: number;
  /** e.g. "8–16 weeks". */
  duration?: ReactNode;
  name: ReactNode;
  description?: ReactNode;
  /** `↳`-prefixed detail lines. */
  points?: readonly ReactNode[];
  /** The "You get" payoff. */
  outcome?: ReactNode;
  outcomeLabel?: ReactNode;
  /** Level of the name heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** A program / offering card — `02 / 04 · 8–16 weeks` header, ↳ points, payoff. */
export const ProgramCard = forwardRef<HTMLDivElement, ProgramCardProps>(function ProgramCard({
  index,
  total,
  duration,
  name,
  description,
  points = [],
  outcome,
  outcomeLabel = 'You get',
  headingLevel = 3,
  className,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h3';
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div ref={ref} className={cn('dhk-programcard', className)} {...rest}>
      <div className="dhk-programcard__meta">
        <span className="dhk-programcard__count">
          {pad(index)} / {pad(total)}
        </span>
        {duration != null && <span>{duration}</span>}
      </div>
      <Heading className="dhk-programcard__name">{name}</Heading>
      {description != null && <p className="dhk-programcard__desc">{description}</p>}
      {points.length > 0 && (
        <ul className="dhk-programcard__points">
          {points.map((p, i) => (
            <li key={i}>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      )}
      {outcome != null && (
        <div className="dhk-programcard__outcome">
          <b>{outcomeLabel}</b>
          {outcome}
        </div>
      )}
    </div>
  );
});
