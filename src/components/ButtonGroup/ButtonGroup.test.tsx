import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '../Button/Button';
import { ButtonGroup } from './ButtonGroup';

describe('ButtonGroup', () => {
  it('names the group, reports its orientation and forwards its ref and DOM props', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ButtonGroup ref={ref} label="Time range" orientation="vertical" data-testid="range" style={{ marginTop: 4 }}>
        <Button variant="outline">1h</Button>
        <Button variant="outline">24h</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole('group', { name: 'Time range' });
    expect(ref.current).toBe(group);
    expect(group).toHaveAttribute('data-orientation', 'vertical');
    expect(group).toHaveAttribute('data-testid', 'range');
    expect(group.style.marginTop).toBe('4px');
    expect(group).toHaveClass('dhk-btngroup');
  });

  it('can be named by a visible heading instead of a label', () => {
    render(<><h3 id="range-heading">Time range</h3><ButtonGroup aria-labelledby="range-heading"><Button>1h</Button></ButtonGroup></>);
    expect(screen.getByRole('group', { name: 'Time range' })).not.toHaveAttribute('aria-label');
  });
});
