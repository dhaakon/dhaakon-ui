import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MetricRow, MetricTile, Sparkline } from './Metrics';

describe('MetricRow and Sparkline style passthrough', () => {
  it('keeps minWidth when the consumer also passes a style', () => {
    render(<MetricRow minWidth="8rem" style={{ marginTop: 8 }} data-testid="row"><MetricTile label="CPU" value="18" /></MetricRow>);
    const row = screen.getByTestId('row');
    expect(row.style.getPropertyValue('--_min')).toBe('8rem');
    expect(row.style.marginTop).toBe('8px');
  });

  it('keeps the sparkline height when the consumer also passes a style', () => {
    const { container } = render(<Sparkline values={[1, 2, 3]} height={48} style={{ opacity: 0.5 }} />);
    const svg = container.querySelector('svg')!;
    expect(svg.style.height).toBe('48px');
    expect(svg.style.opacity).toBe('0.5');
  });
});

describe('Sparkline data', () => {
  it('skips samples that are not finite numbers instead of emitting an invalid shape', () => {
    const { container } = render(<Sparkline values={[1, Number.NaN, 3, Number.POSITIVE_INFINITY, 2]} />);
    const points = container.querySelector('polyline')!.getAttribute('points')!;
    expect(points).not.toMatch(/NaN|Infinity/);
    expect(points.trim().split(/\s+/)).toHaveLength(3);
    expect(container.querySelector('polygon')!.getAttribute('points')).not.toMatch(/NaN|Infinity/);
  });

  it('draws nothing when fewer than two usable samples remain', () => {
    const { container } = render(<Sparkline values={[Number.NaN, 4]} />);
    expect(container.querySelector('svg')).toBeNull();
  });

  it('handles a long series without overflowing the call stack', () => {
    const values = Array.from({ length: 200_000 }, (_, index) => Math.sin(index / 100));
    const { container } = render(<Sparkline values={values} />);
    expect(container.querySelector('polyline')).not.toBeNull();
  });

  it('is named by aria-labelledby as well as aria-label, and hidden otherwise', () => {
    const { container, rerender } = render(<Sparkline values={[1, 2]} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    rerender(<><span id="trend">CPU trend</span><Sparkline values={[1, 2]} aria-labelledby="trend" /></>);
    expect(screen.getByRole('img', { name: 'CPU trend' })).toBeInTheDocument();
  });
});

describe('MetricTile delta', () => {
  const dir = (container: HTMLElement) => container.querySelector('.dhk-metric__delta')!.getAttribute('data-dir');

  it('treats a zero change as flat, whatever its sign', () => {
    const { container, rerender } = render(<MetricTile label="Containers" value="43" delta="+0" />);
    expect(dir(container)).toBe('flat');
    rerender(<MetricTile label="Containers" value="43" delta="-0.0%" />);
    expect(dir(container)).toBe('flat');
  });

  it('reads a typographic minus as a decrease', () => {
    const { container } = render(<MetricTile label="CPU" value="18" delta={'\u221212%'} />);
    expect(dir(container)).toBe('down');
  });

  it('keeps the sign in the text a screen reader gets, since the arrow is decoration', () => {
    const { container, rerender } = render(<MetricTile label="CPU" value="18" delta="-6%" />);
    const delta = container.querySelector('.dhk-metric__delta')!;
    expect(delta.querySelector('[aria-hidden]')).toHaveTextContent('↓');
    expect(delta.textContent?.replace('↓', '').trim()).toBe('\u22126%');
    rerender(<MetricTile label="Memory" value="21" delta="+2%" />);
    expect(container.querySelector('.dhk-metric__delta')!.textContent?.replace('↑', '').trim()).toBe('+2%');
  });

  it('still lets deltaDirection override the inferred direction', () => {
    const { container } = render(<MetricTile label="Latency" value="40" delta="12 ms" deltaDirection="up" />);
    expect(dir(container)).toBe('up');
  });
});
