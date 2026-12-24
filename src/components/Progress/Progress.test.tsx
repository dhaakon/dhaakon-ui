import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { Progress, ProgressRing } from './Progress';

describe('Progress', () => {
  it('names determinate, indeterminate and ring variants', async () => {
    const { container } = render(<><Progress label="Indexing" value={19} /><Progress label="Pulling image" isIndeterminate /><ProgressRing aria-label="Compositing" value={71} /></>);
    expect(screen.getByRole('progressbar', { name: 'Indexing' })).toHaveAttribute('aria-valuenow', '19');
    expect(screen.getByRole('progressbar', { name: 'Pulling image' })).not.toHaveAttribute('aria-valuenow');
    expect(screen.getByRole('progressbar', { name: 'Compositing' })).toHaveAttribute('aria-valuenow', '71');
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('keeps the ring the size it was given and the style it was passed', () => {
    render(<ProgressRing aria-label="Compositing" value={71} size={40} style={{ margin: 4 }} />);
    const ring = screen.getByRole('progressbar', { name: 'Compositing' });
    expect(ring).toHaveStyle({ width: '40px', height: '40px', margin: '4px' });
  });

  it('draws an indeterminate ring as a moving arc with no percentage', () => {
    render(<ProgressRing aria-label="Pulling image" isIndeterminate />);
    const ring = screen.getByRole('progressbar', { name: 'Pulling image' });
    expect(ring).not.toHaveAttribute('aria-valuenow');
    expect(ring).toHaveClass('dhk-progress-ring--indeterminate');
    expect(ring.querySelector('.dhk-progress-ring__label')).toBeNull();
    // A quarter of the circumference, so there is something to see going round.
    const fill = ring.querySelector('.dhk-progress-ring__fill')!;
    expect(Number(fill.getAttribute('stroke-dashoffset'))).toBeCloseTo(Number(fill.getAttribute('stroke-dasharray')) * 0.75, 3);
  });
});

/** Declarations of the first rule whose selector list contains `selector` exactly. */
function rule(css: string, selector: string): string {
  const match = css.match(new RegExp(`(?:^|[},])\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:,[^{]*)?\\{([^}]*)\\}`, 'm'));
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1];
}

describe('Progress styles', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/controls.css'), 'utf8');

  it('fills from the theme-aware text token, never the fixed ink that vanishes on a dark ground', () => {
    for (const selector of ['.dhk-progress__fill', '.dhk-progress-ring__fill', '.dhk-spinner']) {
      expect(rule(css, selector), selector).not.toMatch(/--dhk-(ink|paper)\b/);
    }
    expect(rule(css, '.dhk-progress__fill')).toContain('var(--dhk-text)');
  });

  it('has a colour for every tone the type allows, on the bar and on the ring', () => {
    for (const tone of ['accent', 'info', 'success', 'warning', 'danger']) {
      expect(css, `bar ${tone}`).toContain(`.dhk-progress[data-tone='${tone}'] .dhk-progress__fill`);
      expect(css, `ring ${tone}`).toContain(`.dhk-progress-ring[data-tone='${tone}'] .dhk-progress-ring__fill`);
    }
  });
});
