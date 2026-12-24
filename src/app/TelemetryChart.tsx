'use client';

import { forwardRef, memo, useId, useMemo, useState, type HTMLAttributes } from 'react';
import { useLocale } from 'react-aria-components';
import { cn } from '../lib/cn';

export type TelemetryTone = 'accent' | 'info' | 'success' | 'warning' | 'neutral';

export interface TelemetrySeries {
  /** Unique within the chart. */
  id: string;
  label: string;
  /** One value per label. Missing or non-finite values create a gap, never a fabricated zero. */
  values: readonly (number | null)[];
  tone?: TelemetryTone;
}

export interface TelemetryChartProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: string;
  description?: string;
  /**
   * Sample positions, oldest first. Keep `labels` and `series` referentially
   * stable between renders (state or `useMemo`): the plot is only recomputed
   * when they change.
   */
  labels: readonly string[];
  series: readonly TelemetrySeries[];
  unit?: string;
  height?: number;
  /** Whether the semantic data table is expanded. The reader can always toggle it; a change to this prop is applied on top. */
  showDataTable?: boolean;
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

const COLORS: Record<TelemetryTone, string> = {
  accent: 'var(--dhk-accent-text)',
  info: 'var(--dhk-info)',
  success: 'var(--dhk-success)',
  warning: 'var(--dhk-warning)',
  neutral: 'var(--dhk-text)',
};
const TONES: TelemetryTone[] = ['info', 'accent', 'success', 'warning', 'neutral'];
const DASHES = ['none', '8 4', '2 4', '10 3 2 3', '5 3'];
// The dash pattern advances one extra step per trip round the tones, so 25 series stay distinct.
const dashFor = (index: number) => DASHES[(index + Math.floor(index / TONES.length)) % DASHES.length];
const toneFor = (item: TelemetrySeries, index: number) => COLORS[item.tone ?? TONES[index % TONES.length]];

const WIDTH = 800;
const LEFT = 78;
const RIGHT = WIDTH - 20;
const TOP = 26;

function finite(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Everything about the plot that does not depend on which sample is being inspected. */
function plot(labels: readonly string[], series: readonly TelemetrySeries[], hidden: ReadonlySet<string>, bottom: number) {
  const count = labels.length;
  const x = (index: number) => count <= 1 ? (LEFT + RIGHT) / 2 : LEFT + index / (count - 1) * (RIGHT - LEFT);
  // Normalize before subtracting so a valid +/-1e308 dataset cannot overflow the domain.
  let scale = 1;
  let hasValues = false;
  for (const item of series) {
    if (hidden.has(item.id)) continue;
    for (let index = 0; index < count; index++) {
      const value = item.values[index];
      if (finite(value)) { hasValues = true; scale = Math.max(scale, Math.abs(value)); }
    }
  }
  let minimum = 0;
  let maximum = 0;
  for (const item of series) {
    if (hidden.has(item.id)) continue;
    for (let index = 0; index < count; index++) {
      const value = item.values[index];
      if (!finite(value)) continue;
      minimum = Math.min(minimum, value / scale);
      maximum = Math.max(maximum, value / scale);
    }
  }
  if (minimum === maximum) maximum = minimum + 1;
  const span = maximum - minimum;
  const y = (value: number) => bottom - (value / scale - minimum) / span * (bottom - TOP);
  const lines = series.map((item, seriesIndex) => {
    if (hidden.has(item.id)) return null;
    let previousValid = false;
    const points: string[] = [];
    const dots: { x: number; y: number }[] = [];
    for (let index = 0; index < count; index++) {
      const value = item.values[index];
      if (!finite(value)) { previousValid = false; continue; }
      points.push(`${previousValid ? 'L' : 'M'}${x(index).toFixed(3)},${y(value).toFixed(3)}`);
      // A sample with a gap on both sides has no segment to belong to; mark it with a dot.
      if (!previousValid && (index === count - 1 || !finite(item.values[index + 1]))) dots.push({ x: x(index), y: y(value) });
      previousValid = true;
    }
    return { id: item.id, d: points.join(' '), dots, stroke: toneFor(item, seriesIndex), dash: dashFor(seriesIndex) };
  });
  const ticks = [0, 0.5, 1].map((tick) => ({ tick, value: (minimum + tick * span) * scale, y: bottom - tick * (bottom - TOP) }));
  return { x, lines, ticks, hasValues };
}

interface DataTableProps {
  title: string;
  unit: string;
  labels: readonly string[];
  series: readonly TelemetrySeries[];
}

/** Built only while the disclosure is open, and not rebuilt as the inspected sample moves. */
const DataTable = memo(function DataTable({ title, unit, labels, series }: DataTableProps) {
  const exact = (value: number | null | undefined) => finite(value) ? `${String(value)}${unit ? ` ${unit}` : ''}` : 'No sample';
  return (
    <div className="dhk-chart__table-scroll" role="region" aria-label={`${title} data`} tabIndex={0}>
      <table>
        <caption>{title}{unit ? ` (${unit})` : ''}. All series, including hidden lines.</caption>
        <thead><tr><th scope="col">Sample</th>{series.map((item) => <th scope="col" key={item.id}>{item.label}</th>)}</tr></thead>
        <tbody>{labels.map((label, index) => <tr key={index}><th scope="row">{label}</th>{series.map((item) => <td key={item.id}>{exact(item.values[index])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
});

/** Deterministic SVG chart with non-color series cues, sample inspection and a complete data table. */
export const TelemetryChart = forwardRef<HTMLElement, TelemetryChartProps>(function TelemetryChart({
  title,
  description,
  labels,
  series,
  unit = '',
  height = 260,
  showDataTable = false,
  headingLevel = 3,
  className,
  ...rest
}, ref) {
  const id = useId();
  const { locale } = useLocale();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [sample, setSample] = useState(0);
  const [tableOpen, setTableOpen] = useState(showDataTable);
  const [appliedShowDataTable, setAppliedShowDataTable] = useState(showDataTable);
  if (appliedShowDataTable !== showDataTable) {
    setAppliedShowDataTable(showDataTable);
    setTableOpen(showDataTable);
  }
  const selectedSample = Math.min(sample, Math.max(0, labels.length - 1));
  const chartHeight = Number.isFinite(height) ? Math.max(180, Math.min(640, height)) : 260;
  const bottom = chartHeight - 42;
  const { x, lines, ticks, hasValues } = useMemo(() => plot(labels, series, hidden, bottom), [labels, series, hidden, bottom]);
  const format = useMemo(() => {
    const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
    const scientific = new Intl.NumberFormat(locale, { notation: 'scientific', maximumFractionDigits: 2 });
    return (value: number) => (value !== 0 && (Math.abs(value) >= 1000000 || Math.abs(value) < 0.001) ? scientific : plain).format(value);
  }, [locale]);
  const shown = series.filter((item) => !hidden.has(item.id));
  const valueText = (value: number | null | undefined) => finite(value) ? `${format(value)}${unit ? ` ${unit}` : ''}` : 'No sample';
  const labelIndices = [...new Set([0, Math.floor((labels.length - 1) / 2), labels.length - 1])].filter((index) => index >= 0);
  const sampleText = labels.length > 0
    ? [labels[selectedSample], shown.map((item) => `${item.label} ${valueText(item.values[selectedSample])}`).join(', ')].filter(Boolean).join(': ')
    : undefined;
  const Heading = `h${headingLevel}` as 'h3';

  return (
    <figure ref={ref} {...rest} className={cn('dhk-chart', className)} aria-labelledby={`${id}-title`}>
      <figcaption className="dhk-chart__header">
        <div>
          <Heading id={`${id}-title`}>{title}</Heading>
          {description && <p>{description}</p>}
        </div>
        <span className="dhk-chart__unit">{unit || 'Value'} · {labels.length} samples</span>
      </figcaption>
      <ul className="dhk-chart__legend" aria-label="Chart series visibility">
        {series.map((item, index) => (
          <li key={item.id}>
            <button type="button" aria-pressed={!hidden.has(item.id)} onClick={() => setHidden((previous) => {
              const next = new Set(previous);
              if (next.has(item.id)) next.delete(item.id);
              else next.add(item.id);
              return next;
            })}>
              <svg width="26" height="10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" stroke={toneFor(item, index)} strokeWidth="2" strokeDasharray={dashFor(index)} /></svg>
              {item.label}
              <span className="dhk-chart__legend-state">{hidden.has(item.id) ? 'Hidden' : 'Shown'}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="dhk-chart__plot">
        {/* Time runs left to right in every locale here, and the slider below is pinned to match. */}
        <svg className="dhk-chart__svg" viewBox={`0 0 ${WIDTH} ${chartHeight}`} direction="ltr" role="img" aria-labelledby={`${id}-graphic-title`} aria-describedby={`${id}-graphic-desc`}>
          <title id={`${id}-graphic-title`}>{title}</title>
          <desc id={`${id}-graphic-desc`}>{hasValues ? `${shown.length} visible series, ${labels.length} sample positions. ${unit ? `Unit: ${unit}. ` : ''}Inspect a sample with the slider or open the data table for exact values.` : 'No visible samples. Enable a series or supply data.'}</desc>
          {ticks.map(({ tick, value, y }) => (
            <g key={tick} className="dhk-chart__axis"><line x1={LEFT} x2={RIGHT} y1={y} y2={y} /><text x={LEFT - 10} y={y + 4} textAnchor="end">{format(value)}</text></g>
          ))}
          {labelIndices.map((index) => <text className="dhk-chart__label" key={index} x={x(index)} y={chartHeight - 14} textAnchor={index === 0 ? 'start' : index === labels.length - 1 ? 'end' : 'middle'}>{labels[index]}</text>)}
          {lines.map((line) => line && (
            <g key={line.id} fill="none" stroke={line.stroke} strokeWidth="2.25" strokeDasharray={line.dash}>
              <path d={line.d} vectorEffect="non-scaling-stroke" />
              {line.dots.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="3" strokeDasharray="none" />)}
            </g>
          ))}
          {!hasValues && <text className="dhk-chart__empty" x={(LEFT + RIGHT) / 2} y={(TOP + bottom) / 2} textAnchor="middle">{series.length > 0 && shown.length === 0 ? 'All series hidden' : 'No samples supplied'}</text>}
        </svg>
        {/* The cursor has a layer of its own: moving it must not repaint thousands of plotted segments. */}
        {hasValues && labels.length > 0 && (
          <svg className="dhk-chart__overlay" viewBox={`0 0 ${WIDTH} ${chartHeight}`} aria-hidden="true">
            <line className="dhk-chart__cursor" x1={x(selectedSample)} x2={x(selectedSample)} y1={TOP} y2={bottom} />
          </svg>
        )}
      </div>
      {labels.length > 0 && <div className="dhk-chart__inspection">
        <div className="dhk-chart__inspection-head">
          <label htmlFor={`${id}-sample`}>Inspect sample</label>
          {/* The slider's value text already says this; the visible copy is for sighted readers. */}
          <span aria-hidden="true">{labels[selectedSample]}</span>
        </div>
        <input id={`${id}-sample`} type="range" dir="ltr" min={0} max={Math.max(0, labels.length - 1)} step={1} value={selectedSample} disabled={labels.length < 2} aria-valuetext={sampleText} onChange={(event) => setSample(Number(event.target.value))} />
        <dl>{shown.map((item) => <div key={item.id}><dt>{item.label}</dt><dd>{valueText(item.values[selectedSample])}</dd></div>)}</dl>
      </div>}
      <details className="dhk-chart__data" open={tableOpen} onToggle={(event) => setTableOpen(event.currentTarget.open)}>
        <summary>Data table · exact supplied values</summary>
        {tableOpen && <DataTable title={title} unit={unit} labels={labels} series={series} />}
      </details>
    </figure>
  );
});
