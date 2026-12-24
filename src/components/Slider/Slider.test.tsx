import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Slider } from './Slider';

describe('Slider', () => {
  it('gives the two thumbs of a range different accessible names', () => {
    const { rerender } = render(<Slider<number[]> label="Port range" defaultValue={[20, 60]} />);
    // Both used to be "Port range": nothing said which end a screen-reader user was on.
    expect(screen.getAllByRole('slider').map((thumb) => thumb.getAttribute('aria-label'))).toEqual(['Minimum', 'Maximum']);
    expect(screen.getByRole('slider', { name: 'Minimum Port range' })).toHaveValue('20');
    expect(screen.getByRole('slider', { name: 'Maximum Port range' })).toHaveValue('60');
    rerender(<Slider<number[]> label="Plage" defaultValue={[20, 60]} thumbLabels={['Début', 'Fin']} />);
    expect(screen.getByRole('slider', { name: 'Début Plage' })).toHaveValue('20');
    expect(screen.getByRole('slider', { name: 'Fin Plage' })).toHaveValue('60');
  });

  it('names a single thumb by the label alone', () => {
    render(<Slider label="Memory limit" defaultValue={40} />);
    const thumb = screen.getByRole('slider', { name: 'Memory limit' });
    expect(thumb).not.toHaveAttribute('aria-label');
  });

  it('submits its value under `name`, one entry per thumb, and steps from the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form aria-label="Limits">
        <Slider label="Memory limit" name="memory" defaultValue={40} step={10} onChange={onChange} />
        <Slider<number[]> label="Port range" name="ports" defaultValue={[20, 60]} />
      </form>,
    );
    const form = screen.getByRole('form') as HTMLFormElement;
    // `name` was accepted and silently dropped, so a slider could not be part of a form.
    expect(new FormData(form).get('memory')).toBe('40');
    expect(new FormData(form).getAll('ports')).toEqual(['20', '60']);
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(50);
    expect(new FormData(form).get('memory')).toBe('50');
    await user.keyboard('{End}');
    expect(new FormData(form).get('memory')).toBe('100');
  });

  it('fills from the bottom when vertical and from the inline start when horizontal', () => {
    const { container, rerender } = render(<Slider label="Level" defaultValue={40} />);
    const fill = () => container.querySelector<HTMLElement>('.dhk-slider__fill')!;
    expect(fill().style.width).toBe('40%');
    expect(fill().style.insetInlineStart).toBe('0%');
    rerender(<Slider label="Level" defaultValue={40} orientation="vertical" />);
    expect(container.querySelector('.dhk-slider')).toHaveAttribute('data-orientation', 'vertical');
    expect(fill().style.height).toBe('40%');
    expect(fill().style.bottom).toBe('0%');
    expect(fill().style.width).toBe('');
    expect(screen.getByRole('slider')).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('forwards its ref and hides the output on request', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<Slider ref={ref} aria-label="Level" showValue={false} defaultValue={40} />);
    expect(ref.current).toHaveClass('dhk-slider');
    expect(container.querySelector('output')).toBeNull();
  });
});
