import { createRef } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { ColorField, ColorPicker, ColorSwatch } from './ColorPicker';

describe('ColorPicker', () => {
  it('opens a dialog named by its label, with every control named, and restores focus on Escape', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    render(<ColorPicker ref={ref} label="Accent" hexLabel="Hex value" defaultValue="#ff5a1f" />);
    const trigger = screen.getByRole('button', { name: /Accent/ });
    expect(ref.current).toBe(trigger);
    await user.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Accent' });
    const sliders = within(dialog).getAllByRole('slider');
    expect(sliders.map((slider) => slider.getAttribute('aria-label') ?? document.getElementById(slider.getAttribute('aria-labelledby')!)?.getAttribute('aria-label'))).toEqual(['Color picker', 'Hue', 'Alpha']);
    expect(within(dialog).getByRole('textbox', { name: 'Hex value' })).toHaveValue('#FF5A1F');
    const result = await axe.run(dialog, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('falls back to the trigger for the dialog name when the label is not text', async () => {
    const user = userEvent.setup();
    render(<ColorPicker label={<em>Accent</em>} defaultValue="#ff5a1f" />);
    await user.click(screen.getByRole('button', { name: /Accent/ }));
    expect(await screen.findByRole('dialog')).toHaveAccessibleName(/Accent/);
  });

  it('reports typed hex values as colours', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker label="Accent" defaultValue="#ff5a1f" onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: /Accent/ }));
    const hex = within(await screen.findByRole('dialog')).getByRole('textbox');
    await user.clear(hex);
    await user.type(hex, '2d62ff{Enter}');
    expect(onChange.mock.lastCall![0].toString('hex')).toBe('#2D62FF');
  });
});

describe('ColorField and ColorSwatch', () => {
  it('validates like the other fields and puts state on its box', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<ColorField ref={ref} label="Brand" description="Six hex digits" errorMessage="Not a colour" isRequired />);
    const input = screen.getByRole('textbox', { name: /Brand/ });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Not a colour');
    expect(ref.current!.querySelector('.dhk-label__req')).toHaveTextContent('*');
    expect(container.querySelector('.dhk-searchfield__box')).toHaveAttribute('data-invalid', 'true');
  });

  it('names a swatch by its colour and forwards its ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(<ColorSwatch ref={ref} color="#ff5a1f" />);
    expect(screen.getByRole('img')).toBe(ref.current);
    expect(ref.current).toHaveAccessibleName(/orange/);
  });
});
