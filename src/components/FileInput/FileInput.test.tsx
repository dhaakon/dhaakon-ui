import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { Button } from '../Button/Button';
import { DropZone, FileTrigger } from './FileInput';

describe('DropZone', () => {
  it('names the zone by its label, shows the description and has a keyboard route in', async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <DropZone ref={ref} label="Drop container logs here" description=".log or .txt, up to 20 MB">
        <FileTrigger><Button>Browse…</Button></FileTrigger>
      </DropZone>,
    );
    expect(ref.current).toHaveClass('dhk-dropzone');
    expect(screen.getByRole('button', { name: /Drop container logs here/ })).toBeInTheDocument();
    expect(screen.getByText('.log or .txt, up to 20 MB')).toHaveClass('dhk-dropzone__hint');
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('omits an empty description', () => {
    const { container, rerender } = render(<DropZone label="Drop" description="Small print" />);
    expect(screen.getByText('Small print')).toBeInTheDocument();
    rerender(<DropZone label="Drop" description={false} />);
    expect(container.querySelector('.dhk-dropzone__hint')).toBeNull();
  });
});

describe('FileTrigger', () => {
  it('hands selected files to onSelect with the accept and multiple constraints on the input', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { container } = render(<FileTrigger onSelect={onSelect} allowsMultiple acceptedFileTypes={['.log']}><Button>Browse…</Button></FileTrigger>);
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    expect(input).toHaveAttribute('accept', '.log');
    expect(input.multiple).toBe(true);
    await user.upload(input, [new File(['a'], 'a.log'), new File(['b'], 'b.log')]);
    expect([...onSelect.mock.lastCall![0]].map((file: File) => file.name)).toEqual(['a.log', 'b.log']);
  });
});
