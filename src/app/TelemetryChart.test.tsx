import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it } from 'vitest';
import { TelemetryChart } from './TelemetryChart';

describe('TelemetryChart', () => {
  it('exposes supplied units and exact values in a semantic fallback table', () => {
    render(<TelemetryChart title="Render time" labels={['a', 'b']} unit="ms" series={[{ id: 'cpu', label: 'CPU', values: [1.000001, 2] }]} showDataTable />);
    expect(screen.getByRole('img')).toHaveAccessibleName(/Render time/);
    const table = screen.getByRole('table');
    expect(within(table).getByRole('columnheader', { name: 'CPU' })).toBeInTheDocument();
    expect(within(table).getByRole('cell', { name: '1.000001 ms' })).toBeVisible();
  });

  it('gives the inspection slider a stable name and a value text that carries the sample and its values', () => {
    render(<TelemetryChart title="Render time" labels={['a', 'b']} unit="ms" series={[{ id: 'cpu', label: 'CPU', values: [1.5, 2] }, { id: 'gpu', label: 'GPU', values: [3, null] }]} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAccessibleName('Inspect sample');
    expect(slider).toHaveAttribute('aria-valuetext', 'a: CPU 1.5 ms, GPU 3 ms');
    fireEvent.change(slider, { target: { value: '1' } });
    expect(slider).toHaveAccessibleName('Inspect sample');
    expect(slider).toHaveAttribute('aria-valuetext', 'b: CPU 2 ms, GPU No sample');
  });

  it('keeps the plot and its slider left-to-right together in right-to-left locales', () => {
    const { container } = render(<I18nProvider locale="ar-AE"><TelemetryChart title="Samples" labels={['a', 'b']} series={[{ id: 'one', label: 'One', values: [1, 2] }]} /></I18nProvider>);
    expect(screen.getByRole('slider')).toHaveAttribute('dir', 'ltr');
    expect(container.querySelector('.dhk-chart__svg')).toHaveAttribute('direction', 'ltr');
  });

  it('formats displayed numbers for the provider locale and leaves table values exact', () => {
    render(<I18nProvider locale="de-DE"><TelemetryChart title="Durchsatz" labels={['a', 'b']} unit="ms" series={[{ id: 'one', label: 'Eins', values: [0, 1234.5] }]} showDataTable /></I18nProvider>);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } });
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'b: Eins 1.234,5 ms');
    expect(screen.getByRole('img').textContent).toContain('1.234,5');
    expect(screen.getByRole('cell', { name: '1234.5 ms' })).toBeInTheDocument();
  });

  it('does not build table rows until the table is opened, and follows showDataTable when it changes', () => {
    const labels = Array.from({ length: 300 }, (_, index) => `t${index}`);
    const series = [{ id: 'one', label: 'One', values: labels.map((_, index) => index) }];
    const { container, rerender } = render(<TelemetryChart title="Long" labels={labels} series={series} />);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(container.querySelector('details')).not.toHaveAttribute('open');
    rerender(<TelemetryChart title="Long" labels={labels} series={series} showDataTable />);
    expect(container.querySelector('details')).toHaveAttribute('open');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(300);
  });

  it('does not walk the series again when only the inspected sample moves', () => {
    let reads = 0;
    const labels = Array.from({ length: 500 }, (_, index) => `t${index}`);
    const values = new Proxy(labels.map((_, index) => index % 17), { get(target, key, receiver) { if (typeof key === 'string' && /^\d+$/.test(key)) reads += 1; return Reflect.get(target, key, receiver); } });
    render(<TelemetryChart title="Long" labels={labels} series={[{ id: 'one', label: 'One', values }]} />);
    expect(reads).toBeGreaterThan(500);
    reads = 0;
    fireEvent.change(screen.getByRole('slider'), { target: { value: '250' } });
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', `t250: One ${250 % 17}`);
    expect(reads).toBeLessThan(10);
  });

  it('keeps a sixth series distinguishable from the first and passes attributes to the figure', () => {
    const series = Array.from({ length: 6 }, (_, index) => ({ id: `s${index}`, label: `S${index}`, values: [index, index + 1] }));
    const { container } = render(<TelemetryChart title="Many" labels={['a', 'b']} series={series} data-testid="chart" id="throughput" headingLevel={2} />);
    const groups = [...container.querySelectorAll('.dhk-chart__svg g[stroke]')];
    const signature = (group: Element) => `${group.getAttribute('stroke')}|${group.getAttribute('stroke-dasharray')}`;
    expect(new Set(groups.map(signature)).size).toBe(6);
    expect(screen.getByTestId('chart')).toHaveAttribute('id', 'throughput');
    expect(screen.getByRole('heading', { level: 2, name: 'Many' })).toBeInTheDocument();
  });

  it('toggles plotted series without discarding their accessible data', async () => {
    const user = userEvent.setup();
    const { container } = render(<TelemetryChart title="Samples" labels={['a', 'b']} series={[{ id: 'one', label: 'One', values: [1, 2] }]} showDataTable />);
    expect(container.querySelectorAll('.dhk-chart__svg path')).toHaveLength(1);
    const button = screen.getByRole('button', { name: /One/ });
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelectorAll('.dhk-chart__svg path')).toHaveLength(0);
    expect(screen.getByRole('table')).toHaveTextContent('One');
    expect(screen.getByText('All series hidden')).toBeInTheDocument();
  });

  it('leaves missing-data gaps and keeps huge finite datasets geometrically finite', () => {
    const { container } = render(<TelemetryChart title="Extremes" labels={['a', 'b', 'c', 'd']} series={[{ id: 'data', label: 'Observed', values: [-1e308, null, 1e308, Number.NaN] }]} showDataTable />);
    const path = container.querySelector('.dhk-chart__svg path');
    expect(path?.getAttribute('d')).not.toMatch(/NaN|Infinity/);
    expect(path?.getAttribute('d')?.match(/M/g)).toHaveLength(2);
    expect(screen.getAllByRole('cell', { name: 'No sample' })).toHaveLength(2);
    expect(container.querySelector('.dhk-chart__svg')?.textContent).not.toMatch(/Infinity|NaN/);
  });

  it('renders empty and single-sample datasets without misleading connecting paths', () => {
    const { container, rerender } = render(<TelemetryChart title="Empty" labels={[]} series={[]} />);
    expect(screen.getByText('No samples supplied')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    rerender(<TelemetryChart title="Single" labels={['only']} series={[{ id: 'data', label: 'Observed', values: [0] }]} />);
    expect(container.querySelectorAll('.dhk-chart__svg circle')).toHaveLength(1);
    expect(screen.getByRole('slider')).toBeDisabled();
  });
});
