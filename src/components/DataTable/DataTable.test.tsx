import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Selection, SortDescriptor } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';
import {
  DataCell,
  DataColumn,
  DataRow,
  DataTable,
  DataTableBody,
  DataTableHeader,
  SelectionColumn,
  type DataCellProps,
  type DataColumnProps,
  type DataRowProps,
  type DataTableBodyProps,
  type DataTableHeaderProps,
} from './DataTable';

describe('DataTableBody', () => {
  it('preserves the underlying renderEmptyState callback', () => {
    render(<DataTable aria-label="Experiments"><DataTableHeader><DataColumn isRowHeader>Name</DataColumn></DataTableHeader><DataTableBody renderEmptyState={() => <span>Start an experiment</span>}>{[]}</DataTableBody></DataTable>);
    expect(screen.getByText('Start an experiment')).toBeInTheDocument();
  });

  it('uses explicit emptyText when both empty APIs are supplied', () => {
    render(<DataTable aria-label="Experiments"><DataTableHeader><DataColumn isRowHeader>Name</DataColumn></DataTableHeader><DataTableBody emptyText="No experiments" renderEmptyState={() => <span>Unused</span>}>{[]}</DataTableBody></DataTable>);
    expect(screen.getByText('No experiments')).toBeInTheDocument();
    expect(screen.queryByText('Unused')).not.toBeInTheDocument();
  });
});

const SERVICES = [{ id: 'brain', port: 21700 }, { id: 'zulip', port: 21726 }];

function Services(props: { selectionMode?: 'single' | 'multiple'; onSelectionChange?: (keys: Selection) => void; onSortChange?: (sort: SortDescriptor) => void }) {
  const [sort, setSort] = useState<SortDescriptor>({ column: 'name', direction: 'ascending' });
  return (
    <DataTable
      aria-label="Services"
      selectionMode={props.selectionMode}
      onSelectionChange={props.onSelectionChange}
      sortDescriptor={sort}
      onSortChange={(next) => { props.onSortChange?.(next); setSort(next); }}
    >
      <DataTableHeader>
        {props.selectionMode && <SelectionColumn />}
        <DataColumn id="name" isRowHeader allowsSorting>Service</DataColumn>
        <DataColumn id="port" allowsSorting numeric>Port</DataColumn>
      </DataTableHeader>
      <DataTableBody>
        {SERVICES.map((service) => (
          <DataRow key={service.id} id={service.id} selectable={props.selectionMode != null}>
            <DataCell>{service.id}</DataCell>
            <DataCell numeric>{service.port}</DataCell>
          </DataRow>
        ))}
      </DataTableBody>
    </DataTable>
  );
}

describe('DataTable', () => {
  it('sorts from the column header and states the direction', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<Services onSortChange={onSortChange} />);
    const name = screen.getByRole('columnheader', { name: 'Service' });
    expect(name).toHaveAttribute('aria-sort', 'ascending');
    await user.click(name);
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'descending' });
    expect(name).toHaveAttribute('aria-sort', 'descending');
    await user.click(screen.getByRole('columnheader', { name: 'Port' }));
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'port', direction: 'ascending' });
  });

  it('selects every row from the header checkbox when several can be selected', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(<Services selectionMode="multiple" onSelectionChange={onSelectionChange} />);
    await user.click(within(screen.getAllByRole('columnheader')[0]).getByRole('checkbox'));
    expect(onSelectionChange).toHaveBeenLastCalledWith('all');
    expect(screen.getAllByRole('row', { selected: true })).toHaveLength(2);
  });

  it('offers no select-all box when only one row can be selected', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(<Services selectionMode="single" onSelectionChange={onSelectionChange} />);
    expect(within(screen.getAllByRole('columnheader')[0]).queryByRole('checkbox')).not.toBeInTheDocument();
    await user.click(within(screen.getByRole('row', { name: /zulip/ })).getByRole('checkbox'));
    expect([...(onSelectionChange.mock.lastCall![0] as Set<string>)]).toEqual(['zulip']);
  });

  it('exports prop types named after the components they belong to', () => {
    // Compile-time: each of these must exist and describe its component.
    const column: DataColumnProps = { numeric: true, allowsSorting: true };
    const row: DataRowProps<object> = { selectable: true };
    const cell: DataCellProps = { numeric: true };
    const body: DataTableBodyProps<object> = { emptyText: 'None' };
    const header: DataTableHeaderProps<object> = {};
    expect([column, row, cell, body, header]).toHaveLength(5);
  });
});
