import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';
import { ActivityFeed } from './ActivityFeed';
import { FileList, type UploadFile } from './FileList';
import { FilterBar, type AppliedFilter } from './FilterBar';
import { NotificationList } from './NotificationList';
import { PaginationBar } from './PaginationBar';
import { ProgressSteps } from './ProgressSteps';

describe('FilterBar', () => {
  const filters: AppliedFilter[] = [
    { id: 'status', label: 'status: running' },
    { id: 'project', label: <b>project: dhaakon-network</b> },
    { id: 'owner', label: 'owner: david' },
  ];
  function Harness() {
    const [applied, setApplied] = useState(filters);
    return <FilterBar applied={applied} onRemoveFilter={(id) => setApplied((list) => list.filter((f) => f.id !== id))} onClearAll={() => setApplied([])} resultCount={`${applied.length} filters`} />;
  }

  it('names each remove button after the filter it removes', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: 'Remove filter status: running' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove filter project: dhaakon-network' })).toBeInTheDocument();
    expect(new Set(screen.getAllByRole('button', { name: /Remove filter/ }).map((b) => b.getAttribute('aria-labelledby'))).size).toBe(3);
  });

  it('keeps keyboard focus in the bar as filters are removed', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('button', { name: 'Remove filter project: dhaakon-network' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Remove filter owner: david' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Remove filter status: running' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.closest('.dhk-filterbar')).not.toBeNull();
  });

  it('announces the result count when it changes', () => {
    render(<Harness />);
    expect(screen.getByRole('status')).toHaveTextContent('3 filters');
  });
});

describe('FileList', () => {
  const initial: UploadFile[] = [
    { id: '1', name: 'a.log', size: 2_400_000 },
    { id: '2', name: 'b.log', size: 812_000, progress: 62 },
    { id: '3', name: 'c.bin', size: 480_000_000, error: 'Too large.' },
  ];
  function Harness() {
    const [files, setFiles] = useState(initial);
    return <FileList files={files} onRemove={(id) => setFiles((list) => list.filter((f) => f.id !== id))} />;
  }

  it('keeps keyboard focus in the list as files are removed', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('button', { name: 'Remove c.bin' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Remove b.log' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Remove a.log' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('list', { name: 'Files' })).toHaveFocus();
  });

  it('omits sizes it cannot state and formats the rest for the locale', () => {
    const files: UploadFile[] = [
      { id: 'nan', name: 'nan.bin', size: Number.NaN },
      { id: 'neg', name: 'neg.bin', size: -5 },
      { id: 'ok', name: 'ok.bin', size: 2_400_000 },
      { id: 'big', name: 'big.bin', size: 5 * 1024 ** 4 },
    ];
    const { rerender } = render(<FileList files={files} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows[0].textContent).not.toMatch(/NaN/);
    expect(rows[1].textContent).not.toMatch(/-5/);
    expect(rows[2]).toHaveTextContent('2.3 MB');
    expect(rows[3]).toHaveTextContent('5 TB');
    rerender(<I18nProvider locale="de-DE"><FileList files={files} /></I18nProvider>);
    expect(screen.getAllByRole('listitem')[2]).toHaveTextContent('2,3 MB');
  });
});

describe('FileList wording', () => {
  it('can be translated', () => {
    render(
      <FileList
        label="Dateien"
        labels={{ remove: (name) => `${name} entfernen`, uploading: (name) => `${name} wird hochgeladen` }}
        files={[{ id: 'a', name: 'plan.pdf', progress: 40 }]}
        onRemove={() => {}}
      />,
    );
    expect(screen.getByRole('list', { name: 'Dateien' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'plan.pdf entfernen' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'plan.pdf wird hochgeladen' })).toBeInTheDocument();
  });
});

describe('PaginationBar page size', () => {
  it('goes back to page 1 with a new size, and only reports that when another page was showing', async () => {
    const user = userEvent.setup();
    const calls: [string, number][] = [];
    const bar = (page: number) => (
      <PaginationBar page={page} pageCount={5} pageSize={10} onPageChange={(n) => calls.push(['page', n])} onPageSizeChange={(n) => calls.push(['size', n])} />
    );
    const { rerender } = render(bar(3));
    const choose = async (size: string) => {
      await user.click(screen.getByRole('button', { name: /Rows per page/ }));
      await user.click(await screen.findByRole('option', { name: size }));
    };
    await choose('50');
    expect(calls).toEqual([['size', 50], ['page', 1]]);
    calls.length = 0;
    rerender(bar(1));
    await choose('20');
    expect(calls).toEqual([['size', 20]]);
  });
});

describe('PaginationBar summary', () => {
  const summary = (container: HTMLElement) => container.querySelector('.dhk-pagination__summary')!.textContent;

  it('does not print an impossible range for an empty or out-of-range page', () => {
    const { container, rerender } = render(<PaginationBar page={1} pageCount={1} onPageChange={() => {}} pageSize={20} totalItems={0} itemNoun="services" />);
    expect(summary(container)).toBe('0 services');
    rerender(<PaginationBar page={9} pageCount={2} onPageChange={() => {}} pageSize={20} totalItems={30} itemNoun="services" />);
    expect(summary(container)).toBe('21–30 of 30 services');
  });

  it('formats every number in the summary for the provider locale', () => {
    const { container } = render(<I18nProvider locale="de-DE"><PaginationBar page={60} pageCount={618} onPageChange={() => {}} pageSize={20} totalItems={12345} /></I18nProvider>);
    expect(summary(container)).toBe('1.181–1.200 of 12.345 items');
  });

  it('offers the current page size even when it is not one of the options', async () => {
    const user = userEvent.setup();
    const sizeChange = vi.fn();
    const pageChange = vi.fn();
    render(<PaginationBar page={3} pageCount={10} onPageChange={pageChange} pageSize={25} onPageSizeChange={sizeChange} totalItems={250} />);
    const trigger = screen.getByRole('button', { name: /Rows per page/ });
    expect(trigger).toHaveTextContent('25');
    await user.click(trigger);
    await user.click(await screen.findByRole('option', { name: '50' }));
    expect(sizeChange).toHaveBeenCalledWith(50);
    expect(pageChange).toHaveBeenCalledWith(1);
  });
});

describe('PaginationBar translation', () => {
  it('passes its wording through to the page navigation and the size control', () => {
    render(
      <PaginationBar
        page={2} pageCount={5} onPageChange={() => {}} pageSize={20} onPageSizeChange={() => {}} totalItems={90}
        navigationLabel="Seiten" pageSizeLabel="Zeilen" pageSizeAriaLabel="Zeilen pro Seite"
        labels={{ previous: 'Vorherige Seite', next: 'Nächste Seite', page: (n) => `Seite ${n}` }}
        renderSummary={({ from, to, total }) => `${from}–${to} von ${total}`}
      />,
    );
    const nav = screen.getByRole('navigation', { name: 'Seiten' });
    expect(within(nav).getByRole('button', { name: 'Vorherige Seite' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Seite 3' })).toBeInTheDocument();
    expect(nav).toHaveTextContent('21–40 von 90');
    expect(screen.getByRole('button', { name: /Zeilen pro Seite/ })).toBeInTheDocument();
  });

  it('keeps the default landmark name when none is given', () => {
    render(<PaginationBar page={1} pageCount={2} onPageChange={() => {}} />);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  });
});

describe('ActivityFeed and NotificationList times', () => {
  it('uses <time> only when a machine-readable value is supplied', () => {
    const { container } = render(
      <>
        <ActivityFeed items={[{ id: 1, actor: 'CI', time: '2m ago' }, { id: 2, actor: 'CI', time: '14m ago', dateTime: '2026-09-01T10:00:00Z' }]} />
        <NotificationList items={[{ id: 'a', title: 'Build failed', time: '4m' }, { id: 'b', title: 'Deployed', time: 'Yesterday', dateTime: '2026-08-31' }]} />
      </>,
    );
    const times = [...container.querySelectorAll('time')];
    expect(times.map((t) => t.getAttribute('datetime'))).toEqual(['2026-09-01T10:00:00Z', '2026-08-31']);
    expect(screen.getByText('2m ago').tagName).not.toBe('TIME');
    expect(screen.getByText('4m').tagName).not.toBe('TIME');
  });

  it('lets the unread prefix be translated', () => {
    render(<NotificationList unreadLabel="Ungelesen." items={[{ id: 'a', title: 'Build failed', unread: true }]} />);
    expect(within(screen.getByRole('list', { name: 'Notifications' })).getByRole('listitem')).toHaveTextContent('Ungelesen. Build failed');
  });
});

describe('ProgressSteps', () => {
  it('says which steps are complete in text, not only with a tick', () => {
    render(<ProgressSteps current={1} steps={[{ title: 'Pull image' }, { title: 'Migrate' }, { title: 'Start' }]} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Completed: Pull image');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[1]).not.toHaveTextContent('Completed');
    expect(items[2]).not.toHaveTextContent('Completed');
  });
});
