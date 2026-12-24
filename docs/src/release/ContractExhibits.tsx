import { useMemo, useState } from 'react';
import { parseDate } from '@internationalized/date';
import {
  Avatar, Breadcrumb, Breadcrumbs, Button, Calendar, DhaakonProvider, Field, Input, Pagination, Tag, TagGroup, TagList,
} from '@dhaakon/ui';
import { TelemetryChart, TreeView, type TreeNode } from '@dhaakon/ui/app';
import { Segmented } from '@dhaakon/ui/site';
import { Exhibit, Pane, Readout, useDomReadout } from './Exhibit';

export function FieldVocabulary() {
  const [name, setName] = useState('ab');
  const problem = name.length > 0 && name.length < 3 ? 'Use at least three characters.' : undefined;
  const [ref, described] = useDomReadout<HTMLDivElement>((el) => {
    const input = el.querySelector('input');
    const ids = (input?.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
    const text = ids.map((id) => document.getElementById(id)?.textContent ?? '(missing)').join(' ');
    return `${input?.getAttribute('aria-invalid') === 'true' ? 'invalid' : 'valid'} · described by “${text}”`;
  }, [problem]);
  return (
    <Exhibit
      id="rel-field"
      title="One vocabulary for help and error text"
      was={<>Field took <code>hint</code> and <code>error</code> while every other control took <code>description</code> and <code>errorMessage</code>. Select and ComboBox accepted two sets of value props.</>}
      now={<>Every control takes <code>description</code> and <code>errorMessage</code>; selection is <code>value</code>, <code>defaultValue</code> and <code>onChange</code>.</>}
    >
      <div className="rel-pair">
        <Pane label="1.0, live">
          <div ref={ref}>
            <Field label="Project name" description="Shown in the sidebar." errorMessage={problem}>
              <Input value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
          </div>
          <Readout label="Read from the input">{described}</Readout>
        </Pane>
        <Pane label="The change in a call site">
          <pre className="rel-code"><code>{`// 0.5
<Field label="Project name" hint="Shown in the sidebar." error={problem}>

// 1.0
<Field label="Project name" description="Shown in the sidebar." errorMessage={problem}>`}</code></pre>
        </Pane>
      </div>
    </Exhibit>
  );
}

const tags = [{ id: 'brain', name: 'brain' }, { id: 'cortex', name: 'cortex' }, { id: 'signal', name: 'signal' }];

export function LocalisedNames() {
  const [items, setItems] = useState(tags);
  const [ref, names] = useDomReadout<HTMLDivElement>((el) => {
    const found = [...el.querySelectorAll('button[aria-label]')].map((button) => button.getAttribute('aria-label') ?? '');
    return [...new Set(found)].join(' · ') || 'none';
  }, [items.length]);
  return (
    <Exhibit
      id="rel-locale"
      title="Control names follow the locale"
      was="Hard-coded English strings (“Remove”, “Previous”, “Next”, “Clear search”) replaced the translated names React Aria supplies, in every locale."
      now="The overrides are gone, so names come out in the provider's language. Each has a prop for your own wording."
    >
      <Pane label="1.0, live, in a fr-FR scope">
        <DhaakonProvider locale="fr-FR" disableToasts className="rel-scope">
          <div ref={ref} className="rel-row rel-row--top">
            <TagGroup label="Étiquettes" onRemove={(keys) => setItems((list) => list.filter((item) => !keys.has(item.id)))}>
              <TagList items={items}>{(item: { id: string; name: string }) => <Tag>{item.name}</Tag>}</TagList>
            </TagGroup>
            <Calendar aria-label="Date de déploiement" defaultValue={parseDate('2026-12-23')} />
          </div>
        </DhaakonProvider>
        <div className="rel-row">
          <Readout label="Button names, read from the DOM">{names}</Readout>
          <Button variant="ghost" onPress={() => setItems(tags)}>Restore tags</Button>
        </div>
      </Pane>
    </Exhibit>
  );
}

const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export function SegmentedRoles() {
  const [period, setPeriod] = useState('week');
  const [ref, roles] = useDomReadout<HTMLDivElement>((el) => {
    const group = el.querySelector('[role]');
    const options = el.querySelectorAll('[role="radio"]');
    const stops = [...options].filter((option) => (option as HTMLElement).tabIndex === 0).length;
    return `${group?.getAttribute('role')} with ${options.length} ${options.length === 1 ? 'radio' : 'radios'}, ${stops} tab stop`;
  }, [period]);
  return (
    <Exhibit
      id="rel-segmented"
      title="Segmented is a radio group"
      was="It was announced as a tab list that controlled no panels, and every segment was its own tab stop."
      now="A radio group with one tab stop; arrow keys move and select."
    >
      <div className="rel-row" ref={ref}>
        <Segmented aria-label="Reporting period" options={periods} value={period} onChange={setPeriod} />
        <Readout label="Roles, read from the DOM">{roles}</Readout>
        <Readout label="value">{period}</Readout>
      </div>
    </Exhibit>
  );
}

const POINTS = 50_000;

export function ChartScale() {
  const data = useMemo(() => {
    const labels = Array.from({ length: POINTS }, (_, i) => `t${i}`);
    const values = Array.from({ length: POINTS }, (_, i) => Math.round((50 + 30 * Math.sin(i / 900) + 12 * Math.sin(i / 37)) * 10) / 10);
    return { labels, values };
  }, []);
  const [ref, nodes] = useDomReadout<HTMLDivElement>((el) => String(el.querySelectorAll('*').length));
  return (
    <Exhibit
      id="rel-chart"
      title="Telemetry chart at 50,000 points"
      was="One DOM node per point: 50,068 nodes for this series, and 716 ms for each step of the inspection slider."
      now="The line is one path and the inspector reads from the data, so the node count no longer depends on the series length."
    >
      <div ref={ref}>
        <TelemetryChart
          title="Signal gain"
          description="A synthetic series of 50,000 samples."
          unit="dB"
          headingLevel={4}
          labels={data.labels}
          series={[{ id: 'gain', label: 'Gain', values: data.values }]}
        />
      </div>
      <Readout label="DOM nodes in this chart, counted now">{nodes}</Readout>
    </Exhibit>
  );
}

const files: TreeNode[] = [
  {
    id: 'src', label: 'src', children: [
      { id: 'src/app', label: 'app', children: [{ id: 'src/app/shell', label: 'AppShell.tsx' }, { id: 'src/app/tree', label: 'TreeView.tsx' }] },
      { id: 'src/styles', label: 'styles', children: [{ id: 'src/styles/tokens', label: 'tokens.css' }] },
    ],
  },
  { id: 'tests', label: 'tests', children: [{ id: 'tests/tokens', label: 'tokens.test.ts' }] },
];

export function TreeState() {
  const [expanded, setExpanded] = useState<string[]>(['src']);
  const [selected, setSelected] = useState<string | null>('src/app');
  return (
    <Exhibit
      id="rel-tree"
      title="TreeView shows where the keyboard is, and can be controlled"
      was="Arrow keys moved an invisible position; expansion could not be read or set from outside; each key press re-rendered every row (146 ms at 5,050 rows)."
      now="The active row is outlined, expansion and selection are controllable, and rows are memoised (about 20 ms for the same tree)."
    >
      <div className="rel-pair">
        <Pane label="1.0, live. Focus the tree and use the arrow keys.">
          <TreeView
            label="Project files"
            nodes={files}
            expandedIds={expanded}
            onExpandedChange={setExpanded}
            selectedId={selected}
            onSelect={setSelected}
          />
        </Pane>
        <Pane label="State held by this page">
          <Readout label="expandedIds">{expanded.join(', ') || 'none'}</Readout>
          <Readout label="selectedId">{selected ?? 'none'}</Readout>
          <div className="rel-row">
            <Button variant="outline" onPress={() => setExpanded(['src', 'src/app', 'src/styles', 'tests'])}>Expand all</Button>
            <Button variant="ghost" onPress={() => setExpanded([])}>Collapse all</Button>
          </div>
        </Pane>
      </div>
    </Exhibit>
  );
}

export function PaginationShape() {
  const [page, setPage] = useState(1);
  const [calls, setCalls] = useState(0);
  const [ref, count] = useDomReadout<HTMLDivElement>((el) => String(el.querySelectorAll('.rel-pages-live button, .rel-pages-live .dhk-pagination__ellipsis').length), [page]);
  return (
    <Exhibit
      id="rel-pagination"
      title="Pagination keeps its shape"
      was="The strip grew from 4 to 7 items as you paged, so the next button moved under the pointer. Pressing the current page fired onPageChange. Zero pages read “Page 1 of 0”."
      now="The strip has the same number of slots on every page, the current page is inert, and an empty set reads as one page."
    >
      <div ref={ref} className="rel-stack">
        <Pagination
          className="rel-pages-live"
          page={page}
          pageCount={24}
          onPageChange={(next) => {
            setPage(next);
            setCalls((n) => n + 1);
          }}
          aria-label="Sample of 24 pages"
        />
        <div className="rel-row">
          <Readout label="page">{page}</Readout>
          <Readout label="Items in the strip, counted now">{count}</Readout>
          <Readout label="onPageChange calls">{calls}</Readout>
        </div>
        <Pagination page={1} pageCount={0} onPageChange={() => {}} aria-label="Sample with no pages" summary="No results" />
      </div>
    </Exhibit>
  );
}

export function NamesAndLandmarks() {
  const [ref, read] = useDomReadout<HTMLDivElement>((el) => {
    const avatar = el.querySelector('[role="img"]');
    const nav = el.querySelector('nav');
    const current = el.querySelector('[aria-current]');
    return `avatar “${avatar?.getAttribute('aria-label')}” · ${nav ? 'nav' : 'no nav'} “${nav?.getAttribute('aria-label')}” · current “${current?.textContent?.trim()}”`;
  });
  return (
    <Exhibit
      id="rel-names"
      title="Status and position are in the accessible name"
      was="An avatar's status was a clipped, colour-only dot. Breadcrumbs had no navigation landmark, no current-page marker, and a trailing separator after the last crumb."
      now="Status is part of the avatar's name; breadcrumbs are a labelled landmark whose last crumb is marked current."
    >
      <div ref={ref} className="rel-row">
        <Avatar name="Ada Lovelace" status="busy" />
        <Avatar name="Grace Hopper" status="online" />
        <Breadcrumbs aria-label="Release trail">
          <Breadcrumb href="#/">Overview</Breadcrumb>
          <Breadcrumb href="#/components">Component atlas</Breadcrumb>
          <Breadcrumb>Release notes</Breadcrumb>
        </Breadcrumbs>
      </div>
      <Readout label="Read from the DOM">{read}</Readout>
    </Exhibit>
  );
}
