import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '../Button/Button';
import { Toolbar, ToolbarSeparator } from './Toolbar';

describe('Toolbar', () => {
  it('is one tab stop; arrows move between enabled controls', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Toolbar aria-label="Container actions">
          <Button>Start</Button>
          <ToolbarSeparator />
          <Button isDisabled>Stop</Button>
          <Button>Restart</Button>
        </Toolbar>
        <button>After</button>
      </>,
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Restart' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Restart' })).toHaveFocus();
  });

  it('draws the separator across the toolbar axis: vertical in a row, horizontal in a column', () => {
    render(
      <>
        <Toolbar aria-label="Row"><Button>A</Button><ToolbarSeparator data-testid="in-row" /><Button>B</Button></Toolbar>
        <Toolbar aria-label="Column" orientation="vertical"><Button>C</Button><ToolbarSeparator data-testid="in-column" /><Button>D</Button></Toolbar>
      </>,
    );
    expect(screen.getByTestId('in-row')).toHaveAttribute('aria-orientation', 'vertical');
    // A separator between stacked controls is a horizontal rule; announcing it
    // as vertical described a line that is not there.
    const inColumn = screen.getByTestId('in-column');
    expect(inColumn).not.toHaveAttribute('aria-orientation', 'vertical');
    expect(inColumn.tagName).toBe('HR');
    expect(screen.getAllByRole('separator')).toHaveLength(2);
  });

  it('lets the separator be styled and overridden, and forwards the toolbar ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Toolbar ref={ref} aria-label="Row"><ToolbarSeparator className="mine" orientation="horizontal" /></Toolbar>);
    expect(ref.current).toBe(screen.getByRole('toolbar'));
    const separator = screen.getByRole('separator');
    expect(separator).toHaveClass('dhk-toolbar__separator', 'mine');
    expect(separator.tagName).toBe('HR');
  });
});
