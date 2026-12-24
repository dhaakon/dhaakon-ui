import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Accordion, AccordionItem } from './Accordion';

function Example(props: Partial<Parameters<typeof Accordion>[0]>) {
  return (
    <Accordion {...props}>
      <AccordionItem id="a" title="Compute">Eight cores</AccordionItem>
      <AccordionItem id="b" title="Memory" headingLevel={4}>30 GiB</AccordionItem>
    </Accordion>
  );
}

describe('Accordion', () => {
  it('puts each trigger in a heading of the requested level, wired to its panel', async () => {
    const user = userEvent.setup();
    render(<Example defaultExpandedKeys={['a']} />);
    const compute = screen.getByRole('button', { name: 'Compute' });
    expect(compute.closest('h3')).toHaveClass('dhk-accordion__heading');
    expect(screen.getByRole('button', { name: 'Memory' }).closest('h4')).not.toBeNull();
    expect(compute).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(compute.getAttribute('aria-controls')!)).toHaveTextContent('Eight cores');
    await user.click(screen.getByRole('button', { name: 'Memory' }));
    // Single-open by default.
    expect(compute).toHaveAttribute('aria-expanded', 'false');
  });

  it('reports controlled expansion without changing it', async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    render(<Example expandedKeys={['a']} onExpandedChange={onExpandedChange} />);
    await user.click(screen.getByRole('button', { name: 'Memory' }));
    expect(onExpandedChange).toHaveBeenCalledWith(new Set(['b']));
    expect(screen.getByRole('button', { name: 'Compute' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('styles away the space a collapsed panel and a bare heading would otherwise take', () => {
    // Layout is measured in Chrome; this keeps the two rules that fix it from being dropped.
    const css = readFileSync(resolve(process.cwd(), 'src/styles/controls.css'), 'utf8');
    expect(css).toMatch(/\.dhk-accordion__heading\s*\{[^}]*margin:\s*0/);
    expect(css).toMatch(/\.dhk-accordion__panel\[hidden\]\s*\{[^}]*padding(-bottom)?:\s*0/);
    const { container } = render(<Example />);
    expect(container.querySelectorAll('.dhk-accordion__panel[hidden]')).toHaveLength(2);
  });
});
