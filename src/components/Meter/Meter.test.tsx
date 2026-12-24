import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { Meter } from './Meter';

describe('Meter', () => {
  it('exposes a named measurement with range and value', async () => {
    const { container } = render(<Meter label="Disk usage" value={78} />);
    const meter = screen.getByRole('meter', { name: 'Disk usage' });
    expect(meter).toHaveAttribute('role', 'meter');
    expect(meter).toHaveAttribute('aria-valuenow', '78');
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('marks the level where the stylesheet looks for it', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/controls-2.css'), 'utf8');
    const { container } = render(<><Meter label="Disk" value={19} /><Meter label="Memory" value={78} /><Meter label="Inodes" value={94} /></>);
    for (const level of ['warning', 'critical']) {
      // Every selector the stylesheet keys on this level has to match a fill in the DOM.
      const selectors = [...css.matchAll(/^([^\n{}]*\[data-level='(\w+)'\][^\n{]*)\{/gm)].filter((m) => m[2] === level).map((m) => m[1].trim());
      expect(selectors.length, level).toBeGreaterThan(0);
      for (const selector of selectors) expect(container.querySelectorAll(selector), selector).toHaveLength(1);
    }
  });

  it('takes thresholds as fractions of the range, whatever the range is', () => {
    render(<Meter label="Queue" minValue={0} maxValue={200} value={150} warnAt={0.5} criticalAt={0.7} />);
    expect(screen.getByRole('meter', { name: 'Queue' })).toHaveAttribute('data-level', 'critical');
  });
});
