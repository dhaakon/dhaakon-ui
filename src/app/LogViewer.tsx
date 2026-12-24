'use client';

import { forwardRef, memo, useEffect, useId, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { Button } from '../components/Button/Button';
import { cn } from '../lib/cn';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  /** Unique stable key within the supplied collection. */
  id: string;
  /** Supplied display timestamp. The viewer never invents clock times. */
  timestamp: string;
  level: LogLevel;
  message: string;
  source?: string;
}

export interface LogViewerProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /**
   * Ordered oldest first. The viewer retains the tail and never sorts or invents timestamps.
   * Treat entries as immutable: append by passing a new array that reuses the existing
   * objects, and only the new rows are rendered.
   */
  entries: readonly LogEntry[];
  label?: string;
  /** Maximum retained visible snapshot, clamped to 1–5,000. Defaults to 200. */
  maxEntries?: number;
  /** Label the caller-supplied feed as streaming; this component does not connect to a backend. */
  isStreaming?: boolean;
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

// Search text is built once per entry object, not once per keystroke per entry.
const haystacks = new WeakMap<LogEntry, string>();
function haystack(entry: LogEntry) {
  let text = haystacks.get(entry);
  if (text === undefined) {
    text = `${entry.timestamp} ${entry.source ?? ''} ${entry.level} ${entry.message}`.toLocaleLowerCase();
    haystacks.set(entry, text);
  }
  return text;
}

const Row = memo(function Row({ entry }: { entry: LogEntry }) {
  return (
    <li className="dhk-log__entry" data-level={entry.level}>
      <span className="dhk-log__time">{entry.timestamp}</span>
      <span className="dhk-log__level">{entry.level}</span>
      <span className="dhk-log__message">{entry.source && <span className="dhk-log__source">[{entry.source}] </span>}{entry.message}</span>
    </li>
  );
});

/** Searchable bounded log view. Pause freezes a snapshot; resuming catches up with the supplied data. */
export const LogViewer = forwardRef<HTMLElement, LogViewerProps>(function LogViewer({ entries, label = 'Event log', maxEntries = 200, isStreaming = false, headingLevel = 3, className, ...rest }, ref) {
  const titleId = useId();
  const searchId = useId();
  const levelId = useId();
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<LogLevel | 'all'>('all');
  const [snapshot, setSnapshot] = useState<readonly LogEntry[] | null>(null);
  const [showNewestFirst, setShowNewestFirst] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const announce = useRef(false);
  const limit = Number.isFinite(maxEntries) ? Math.max(1, Math.min(5000, Math.trunc(maxEntries))) : 200;
  const paused = snapshot != null;
  const source = snapshot ?? entries;
  const recent = useMemo(() => source.slice(-limit), [source, limit]);
  const needle = query.trim().toLocaleLowerCase();
  const filtered = useMemo(
    () => recent.filter((entry) => (level === 'all' || entry.level === level) && (!needle || haystack(entry).includes(needle))),
    [recent, level, needle],
  );
  const visible = useMemo(() => (showNewestFirst ? [...filtered].reverse() : filtered), [filtered, showNewestFirst]);
  const summary = `${visible.length} of ${recent.length} retained events · limit ${limit}${paused ? ' · updates paused' : ''}`;
  const Heading = `h${headingLevel}` as 'h3';

  // The count is spoken only after the reader changed something. Left live, every
  // event that arrives while streaming would interrupt them with a new total.
  const byReader = <Args extends unknown[]>(action: (...args: Args) => void) => (...args: Args) => {
    announce.current = true;
    action(...args);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render on purpose: `announce` decides
  useEffect(() => {
    if (!announce.current) return;
    announce.current = false;
    setAnnouncement(summary);
  });

  return (
    <section ref={ref} {...rest} className={cn('dhk-log', className)} aria-labelledby={titleId}>
      <header className="dhk-log__header">
        <Heading id={titleId}>{label}</Heading>
        <span className="dhk-log__mode">{paused ? 'Snapshot paused' : isStreaming ? 'Receiving supplied events' : 'Supplied snapshot'}</span>
        <Button variant="outline" size="sm" aria-pressed={paused} onClick={byReader(() => setSnapshot(paused ? null : entries.slice(-limit).map((entry) => ({ ...entry }))))}>
          {paused ? 'Resume updates' : 'Pause updates'}
        </Button>
      </header>
      <div className="dhk-log__filters">
        <label htmlFor={searchId}>
          Search events
          <input id={searchId} type="search" value={query} onChange={byReader((event) => setQuery(event.target.value))} placeholder="Message, source or timestamp…" />
        </label>
        <label htmlFor={levelId}>
          Level
          <select id={levelId} value={level} onChange={byReader((event) => setLevel(event.target.value as LogLevel | 'all'))}>
            <option value="all">All levels</option>
            <option value="debug">Debug</option>
            <option value="info">Info</option>
            <option value="warn">Warning</option>
            <option value="error">Error</option>
          </select>
        </label>
        <Button variant="ghost" size="sm" aria-pressed={showNewestFirst} onClick={byReader(() => setShowNewestFirst((previous) => !previous))}>
          Newest first
        </Button>
      </div>
      <p className="dhk-log__summary">{summary}</p>
      <p className="dhk-sr-only" role="status">{announcement}</p>
      <div className="dhk-log__scroll" role="region" aria-label={`${label} entries`} tabIndex={0}>
        {visible.length === 0 ? (
          <p className="dhk-log__empty">{recent.length === 0 ? 'No events supplied.' : 'No matching events. Change the search or level filter.'}</p>
        ) : (
          <ol className="dhk-log__entries" aria-live="off">
            {visible.map((entry) => <Row key={entry.id} entry={entry} />)}
          </ol>
        )}
      </div>
    </section>
  );
});
