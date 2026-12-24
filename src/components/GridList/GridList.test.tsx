import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GridList, GridListAction, GridListItem } from './GridList';

describe('GridList', () => {
  it('preserves the underlying renderEmptyState callback', () => {
    render(<GridList aria-label="Services" renderEmptyState={() => <span>Start a service</span>}>{[]}</GridList>);
    expect(screen.getByText('Start a service')).toBeInTheDocument();
  });

  it('uses explicit emptyText when both empty APIs are supplied', () => {
    render(<GridList aria-label="Services" emptyText="No services" renderEmptyState={() => <span>Unused</span>}>{[]}</GridList>);
    expect(screen.getByText('No services')).toBeInTheDocument();
    expect(screen.queryByText('Unused')).not.toBeInTheDocument();
  });

  it('derives textValue from plain-text rows so type-to-select works without a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const user = userEvent.setup();
    render(
      <GridList aria-label="Services" selectionMode="single">
        <GridListItem id="brain">brain</GridListItem>
        <GridListItem id="zulip">zulip</GridListItem>
      </GridList>,
    );
    expect(warn).not.toHaveBeenCalled();
    await user.tab();
    await user.keyboard('z');
    expect(screen.getByRole('row', { name: 'zulip' })).toHaveFocus();
  });

  it('lets a row action be disabled, labelled and styled without selecting the row', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    const onSelectionChange = vi.fn();
    render(
      <GridList aria-label="Services" selectionMode="multiple" onSelectionChange={onSelectionChange}>
        <GridListItem id="brain" textValue="brain">
          brain
          <GridListAction aria-label="Restart brain" onPress={onPress} className="mine">Restart</GridListAction>
          <GridListAction aria-label="Remove brain" isDisabled>Remove</GridListAction>
        </GridListItem>
      </GridList>,
    );
    const restart = screen.getByRole('button', { name: 'Restart brain' });
    expect(restart).toHaveClass('dhk-gridlist__action', 'mine');
    await user.click(restart);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Remove brain' })).toBeDisabled();
  });
});
