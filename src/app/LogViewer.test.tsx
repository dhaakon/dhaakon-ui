import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LogViewer, type LogEntry } from './LogViewer';

const entries: LogEntry[] = [
  { id: '1', timestamp: '00:00.00', level: 'info', message: 'Run started', source: 'runner' },
  { id: '2', timestamp: '00:00.50', level: 'warn', message: 'Slow sample', source: 'sampler' },
  { id: '3', timestamp: '00:01.00', level: 'error', message: 'Artifact failed', source: 'writer' },
];

// The count is shown in a plain paragraph; the live region beside it repeats it only on request.
const summary = () => document.querySelector('.dhk-log__summary');

describe('LogViewer', () => {
  it('bounds supplied data, filters by text and level, and states snapshot provenance', async () => {
    const user = userEvent.setup();
    render(<LogViewer entries={entries} maxEntries={2} />);
    expect(screen.queryByText('Run started')).not.toBeInTheDocument();
    expect(screen.getByText('Supplied snapshot')).toBeVisible();
    expect(summary()).toHaveTextContent('2 of 2 retained events · limit 2');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Level' }), 'error');
    expect(screen.queryByText('Slow sample')).not.toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'missing');
    expect(screen.getByText(/No matching events/)).toBeVisible();
  });

  it('freezes updates while paused, retains search, and catches up on resume', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LogViewer entries={entries.slice(0, 1)} isStreaming />);
    await user.click(screen.getByRole('button', { name: 'Pause updates' }));
    rerender(<LogViewer entries={entries} isStreaming />);
    expect(screen.queryByText('Artifact failed')).not.toBeInTheDocument();
    expect(screen.getByText('Snapshot paused')).toBeVisible();
    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'run');
    expect(screen.getByText('Run started')).toBeVisible();
    await user.clear(screen.getByRole('searchbox'));
    await user.click(screen.getByRole('button', { name: 'Resume updates' }));
    expect(screen.getByText('Artifact failed')).toBeVisible();
    expect(screen.getByText('Receiving supplied events')).toBeVisible();
  });

  it('reverses display order explicitly and normalizes invalid retention limits', async () => {
    const user = userEvent.setup();
    render(<LogViewer entries={entries} maxEntries={Number.NaN} />);
    expect(summary()).toHaveTextContent('limit 200');
    await user.click(screen.getByRole('button', { name: 'Newest first' }));
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('Artifact failed');
  });

  it('does not announce incoming events, only the result of the reader\'s own filter and pause actions', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LogViewer entries={entries.slice(0, 1)} isStreaming />);
    const status = screen.getByRole('status');
    const spoken = status.textContent;
    rerender(<LogViewer entries={entries.slice(0, 2)} isStreaming />);
    rerender(<LogViewer entries={entries} isStreaming />);
    // The visible count follows the feed; the live region stays quiet.
    expect(summary()).toHaveTextContent('3 of 3 retained events · limit 200');
    expect(status.textContent).toBe(spoken);
    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'slow');
    expect(status).toHaveTextContent('1 of 3 retained events');
    await user.click(screen.getByRole('button', { name: 'Pause updates' }));
    expect(status).toHaveTextContent('updates paused');
  });

  it('filters and re-renders without re-reading rows that did not change', async () => {
    const user = userEvent.setup();
    let reads = 0;
    const many: LogEntry[] = Array.from({ length: 300 }, (_, index) => {
      const entry = { id: String(index), timestamp: `00:${index}`, level: 'info' } as LogEntry;
      Object.defineProperty(entry, 'message', { enumerable: true, get() { reads += 1; return `Request ${index} handled`; } });
      return entry;
    });
    const { rerender } = render(<LogViewer entries={many} maxEntries={500} isStreaming />);
    // The first search reads each entry once to build its search text.
    await user.type(screen.getByRole('searchbox'), 'r');
    reads = 0;
    // Every row still matches: nothing has to be rebuilt or re-read.
    await user.type(screen.getByRole('searchbox'), 'e');
    expect(summary()).toHaveTextContent('300 of 300 retained events · limit 500');
    expect(reads).toBeLessThanOrEqual(2);
    // One appended event costs one row, not the whole list.
    rerender(<LogViewer entries={[...many, { id: 'new', timestamp: '09:00', level: 'warn', message: 'Request late' }]} maxEntries={500} isStreaming />);
    expect(summary()).toHaveTextContent('301 of 301 retained events · limit 500');
    expect(reads).toBeLessThanOrEqual(2);
  });

  it('passes attributes to its section and lets the page choose the heading level', () => {
    render(<LogViewer entries={entries} label="Deploy log" headingLevel={2} id="deploy-log" data-testid="log" className="mine" />);
    expect(screen.getByTestId('log')).toHaveAttribute('id', 'deploy-log');
    expect(screen.getByTestId('log')).toHaveClass('dhk-log', 'mine');
    expect(screen.getByRole('heading', { level: 2, name: 'Deploy log' })).toBeInTheDocument();
  });
});
