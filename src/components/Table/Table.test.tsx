import { createRef } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { Table, type Column } from './Table';

interface Service { name: string; port: number }
const rows: Service[] = [{ name: 'brain', port: 21700 }, { name: 'zulip', port: 21726 }];

describe('Table', () => {
  it('renders a captioned table with column headers and a header cell for each row', async () => {
    const columns: Column<Service>[] = [{ key: 'name', header: 'Service', rowHeader: true }, { key: 'port', header: 'Port', numeric: true }];
    const { container } = render(<Table columns={columns} data={rows} rowKey={(row) => row.name} caption="Services" />);
    const table = screen.getByRole('table', { name: 'Services' });
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Service', 'Port']);
    expect(within(table).getByRole('rowheader', { name: 'brain' })).toBeInTheDocument();
    expect(within(table).getByRole('cell', { name: '21700' })).toHaveClass('dhk-table__num');
    const result = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('accepts columns that are not a field of the row, such as actions', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const columns: Column<Service>[] = [
      { key: 'name', header: 'Service' },
      { key: 'port', header: 'Port' },
      { key: 'port-hex', header: 'Port (hex)', cell: (row) => row.port.toString(16) },
      { key: 'actions', header: <span className="dhk-sr-only">Actions</span>, cell: (row) => <button>Restart {row.name}</button> },
    ];
    render(<Table columns={columns} data={rows} />);
    expect(screen.getByRole('button', { name: 'Restart zulip' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '54c4' })).toBeInTheDocument();
    // No duplicate-key or unknown-prop complaints from React.
    expect(error).not.toHaveBeenCalled();
  });

  it('spans the empty message across every column', () => {
    const columns: Column<Service>[] = [{ key: 'name', header: 'Service' }, { key: 'port', header: 'Port' }];
    render(<Table columns={columns} data={[]} emptyText="No services yet" />);
    expect(screen.getByRole('cell', { name: 'No services yet' })).toHaveAttribute('colspan', '2');
  });

  it('forwards its ref and attributes to the table element', () => {
    const ref = createRef<HTMLTableElement>();
    render(<Table ref={ref} columns={[{ key: 'name', header: 'Service' }]} data={rows} aria-label="Services" id="services" />);
    expect(ref.current).toBe(screen.getByRole('table', { name: 'Services' }));
    expect(ref.current).toHaveAttribute('id', 'services');
  });
});

describe('a Table wider than its place', () => {
  const columns: Column<Service>[] = [{ key: 'name', header: 'Service' }, { key: 'port', header: 'Port' }];
  let resize: () => void;
  /** jsdom has no layout: say how wide the table and its box are, as a browser would find on a resize. */
  function layOut(table: number, box: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(Math.max(table, box));
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(box);
    act(() => resize());
  }
  const original = globalThis.ResizeObserver;
  afterEach(() => { globalThis.ResizeObserver = original; });
  function renderTable(props: Partial<React.ComponentProps<typeof Table<Service>>>) {
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) { resize = () => callback([], this as unknown as ResizeObserver); }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    return render(<Table columns={columns} data={rows} {...props} />);
  }

  it.each([
    { by: 'its caption', props: { caption: 'Services' } },
    { by: 'its label', props: { 'aria-label': 'Services' } },
    { by: 'its label rather than its caption', props: { 'aria-label': 'Services', caption: 'Updated a minute ago' } },
  ])('scrolls in a tab stop named by $by, for as long as it does not fit', async ({ props }) => {
    const { container } = renderTable(props);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    layOut(800, 390);
    const region = screen.getByRole('region', { name: 'Services' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toContainElement(screen.getByRole('table'));
    const result = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
    layOut(800, 900);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(container.querySelector('.dhk-table-wrap')).not.toHaveAttribute('tabindex');
  });

  it('is a tab stop without a role when the table has no name to give it', () => {
    const { container } = renderTable({});
    layOut(800, 390);
    expect(container.querySelector('.dhk-table-wrap')).toHaveAttribute('tabindex', '0');
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
