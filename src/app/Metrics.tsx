import { forwardRef, type HTMLAttributes, type ReactNode, type SVGAttributes } from 'react';
import { cn } from '../lib/cn';

export interface SparklineProps extends Omit<SVGAttributes<SVGSVGElement>, 'values' | 'height'> {
  /** Samples, oldest first. Entries that are not finite numbers are skipped. */
  values: readonly number[];
  tone?: 'neutral' | 'accent' | 'success' | 'danger';
  /** Fill the area under the line. */
  area?: boolean;
  height?: number;
}

/**
 * A tiny trend line. Decorative by default — the number beside it carries the
 * meaning, so it is hidden from assistive tech unless you give it a label
 * (`aria-label` or `aria-labelledby`).
 */
export const Sparkline = forwardRef<SVGSVGElement, SparklineProps>(function Sparkline({
  values,
  tone = 'neutral',
  area = true,
  height = 32,
  className,
  style,
  ...rest
}, ref) {
  // A loop, not Math.min(...values): spreading a long series overflows the call stack.
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    count += 1;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (count < 2) return null;

  // A flat series would divide by zero; draw it down the middle instead.
  const span = max - min || 1;
  const step = 100 / (count - 1);
  const points: string[] = [];
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    points.push(`${+(points.length * step).toFixed(3)},${+(100 - ((value - min) / span) * 100).toFixed(3)}`);
  }
  const line = points.join(' ');
  const named = rest['aria-label'] != null || rest['aria-labelledby'] != null;

  return (
    <svg
      ref={ref}
      className={cn('dhk-sparkline', className)}
      data-tone={tone}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      role={named ? 'img' : undefined}
      aria-hidden={named ? undefined : true}
      {...rest}
      style={{ height, ...style }}
    >
      {area && <polygon className="dhk-sparkline__area" points={`0,100 ${line} 100,100`} />}
      <polyline className="dhk-sparkline__line" points={line} />
    </svg>
  );
});

export interface MetricTileProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  /**
   * Signed change, e.g. `+12%` or `-0.4 ms`. The sign drives the direction and
   * so the colour; a change of zero is flat whatever its sign.
   */
  delta?: string;
  /** Overrides the direction inferred from `delta`'s sign. */
  deltaDirection?: 'up' | 'down' | 'flat';
  /** Set when rising is bad — error rate, latency, cost. */
  invertDelta?: boolean;
  /** Context under the value: "vs. last week". */
  caption?: ReactNode;
  /** A `<Sparkline>`, or any small visual. */
  chart?: ReactNode;
}

const MINUS = '\u2212';

function inferDirection(delta: string): 'up' | 'down' | 'flat' {
  const text = delta.trim();
  const magnitude = Number.parseFloat(text.replace(/^[+\-\u2212]\s*/, '').replace(',', '.'));
  if (magnitude === 0) return 'flat';
  if (text.startsWith('-') || text.startsWith(MINUS)) return 'down';
  if (text.startsWith('+')) return 'up';
  return 'flat';
}

/**
 * One number, with optional change and trend.
 *
 * `invertDelta` matters more than it looks: an increase is not automatically
 * good, and colouring a rising error rate green is worse than not colouring it.
 */
export const MetricTile = forwardRef<HTMLDivElement, MetricTileProps>(function MetricTile({
  label,
  value,
  unit,
  delta,
  deltaDirection,
  invertDelta,
  caption,
  chart,
  className,
  ...rest
}, ref) {
  const dir = deltaDirection ?? (delta == null ? undefined : inferDirection(delta));
  const magnitude = delta?.trim().replace(/^[+\-\u2212]\s*/, '');

  return (
    <div
      ref={ref}
      className={cn('dhk-metric', className)}
      data-invert={invertDelta ? '' : undefined}
      {...rest}
    >
      <span className="dhk-metric__label">{label}</span>
      <span className="dhk-metric__value">
        {value}
        {unit != null && <span className="dhk-metric__unit">{unit}</span>}
      </span>
      {(delta != null || caption != null) && (
        <span className="dhk-metric__foot">
          {delta != null && (
            <span className="dhk-metric__delta" data-dir={dir}>
              {/* The arrow is for the eye. The sign is what gets read, and it needs no translation. */}
              <span aria-hidden>{dir === 'up' ? '↑' : dir === 'down' ? '↓' : '→'} </span>
              {dir !== 'flat' && <span className="dhk-sr-only">{dir === 'up' ? '+' : MINUS}</span>}
              {magnitude}
            </span>
          )}
          {caption}
        </span>
      )}
      {chart}
    </div>
  );
});

export interface MetricRowProps extends HTMLAttributes<HTMLDivElement> {
  /** Minimum tile width before the row wraps. Default `12rem`. */
  minWidth?: string;
  children: ReactNode;
}

/** A hairline-separated band of `MetricTile`s that wraps on narrow screens. */
export const MetricRow = forwardRef<HTMLDivElement, MetricRowProps>(function MetricRow({ minWidth = '12rem', className, style, children, ...rest }, ref) {
  return (
    <div
      ref={ref}
      className={cn('dhk-metricrow', className)}
      {...rest}
      style={{ ['--_min' as string]: minWidth, ...style }}
    >
      {children}
    </div>
  );
});
