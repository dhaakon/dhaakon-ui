import { createRef, type ReactElement, type Ref } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActivityFeed } from './ActivityFeed';
import { AppShell } from './AppShell';
import { CodeSnippet } from './CodeSnippet';
import { DataView } from './DataView';
import { ErrorPage } from './ErrorPage';
import { FileList } from './FileList';
import { FilterBar } from './FilterBar';
import { FormSection, SettingRow } from './Form';
import { HeaderNav } from './HeaderNav';
import { InlineCTA } from './InlineCTA';
import { LogViewer } from './LogViewer';
import { LoginPanel } from './LoginPanel';
import { MetricRow, MetricTile, Sparkline } from './Metrics';
import { NotificationList } from './NotificationList';
import { PageHeader, SectionHeader } from './PageHeader';
import { PaginationBar } from './PaginationBar';
import { ProgressSteps } from './ProgressSteps';
import { SidebarNav } from './SidebarNav';
import { StatList } from './StatList';
import { TelemetryChart } from './TelemetryChart';
import { TreeView } from './TreeView';
import { CapabilityIndex } from '../site/CapabilityIndex';
import { CtaLink } from '../site/CtaLink';
import { DisplayHeading } from '../site/DisplayHeading';
import { FieldNote } from '../site/FieldNote';
import { LogoMarquee } from '../site/LogoMarquee';
import { Marker } from '../site/Marker';
import { NumberedItem, NumberedList } from '../site/NumberedList';
import { OfferCard } from '../site/OfferCard';
import { ProcessStep } from '../site/ProcessStep';
import { ProgramCard } from '../site/ProgramCard';
import { SectionIntro, SectionMarker } from '../site/Section';
import { Segmented } from '../site/Segmented';
import { SiteFooter } from '../site/SiteFooter';
import { StatusBar } from '../site/StatusBar';

// Every component that renders its own root takes a ref to it and passes
// `className`, `style`, `id` and `data-*` to that same element.
type Extra = { ref: Ref<never>; id: string; className: string; style: { marginTop: number }; 'data-testid': string };
const cases: [name: string, root: string, element: (extra: Extra) => ReactElement][] = [
  ['ActivityFeed', 'dhk-feed', (p) => <ActivityFeed {...p} items={[{ id: 1, actor: 'CI' }]} />],
  ['AppShell', 'dhk-shell', (p) => <AppShell {...p}>Content</AppShell>],
  ['CodeSnippet', 'dhk-code', (p) => <CodeSnippet {...p} code="{}" />],
  ['DataView', 'dhk-dataview', (p) => <DataView {...p}>rows</DataView>],
  ['ErrorPage', 'dhk-errorpage', (p) => <ErrorPage {...p} title="Gone" />],
  ['FileList', 'dhk-filelist', (p) => <FileList {...p} files={[{ id: '1', name: 'a.log' }]} />],
  ['FilterBar', 'dhk-filterbar', (p) => <FilterBar {...p} resultCount="3" />],
  ['FormSection', 'dhk-formsection', (p) => <FormSection {...p} title="General">fields</FormSection>],
  ['SettingRow', 'dhk-settingrow', (p) => <SettingRow {...p} title="Restart" control={<button>On</button>} />],
  ['HeaderNav', 'dhk-headernav', (p) => <HeaderNav {...p} brand="Dhaakon" />],
  ['InlineCTA', 'dhk-inlinecta', (p) => <InlineCTA {...p} title="Upgrade" />],
  ['LogViewer', 'dhk-log', (p) => <LogViewer {...p} entries={[]} />],
  ['LoginPanel', 'dhk-authpanel', (p) => <LoginPanel {...p} submit={<button type="submit">Go</button>}>fields</LoginPanel>],
  ['Sparkline', 'dhk-sparkline', (p) => <Sparkline {...p} values={[1, 2, 3]} />],
  ['MetricTile', 'dhk-metric', (p) => <MetricTile {...p} label="CPU" value="18" />],
  ['MetricRow', 'dhk-metricrow', (p) => <MetricRow {...p}>tiles</MetricRow>],
  ['NotificationList', 'dhk-notiflist', (p) => <NotificationList {...p} items={[{ id: '1', title: 'Built' }]} />],
  ['PageHeader', 'dhk-pageheader', (p) => <PageHeader {...p} title="Instance" />],
  ['SectionHeader', 'dhk-sectionheader', (p) => <SectionHeader {...p} title="Volumes" />],
  ['PaginationBar', 'dhk-paginationbar', (p) => <PaginationBar {...p} page={1} pageCount={3} onPageChange={() => {}} />],
  ['ProgressSteps', 'dhk-steps', (p) => <ProgressSteps {...p} current={0} steps={[{ title: 'One' }]} />],
  ['SidebarNav', 'dhk-sidenav', (p) => <SidebarNav {...p} groups={[{ items: [{ label: 'Instance', href: '/' }] }]} />],
  ['StatList', 'dhk-statlist', (p) => <StatList {...p} stats={[{ label: 'Type', value: 'metal' }]} />],
  ['TelemetryChart', 'dhk-chart', (p) => <TelemetryChart {...p} title="Latency" labels={['a']} series={[]} />],
  ['TreeView', 'dhk-tree', (p) => <TreeView {...p} label="Files" nodes={[{ id: 'a', label: 'A' }]} />],
  ['CapabilityIndex', 'dhk-capindex', (p) => <CapabilityIndex {...p} items={['One']} />],
  ['CtaLink', 'dhk-cta', (p) => <CtaLink {...p} href="/next">Next</CtaLink>],
  ['DisplayHeading', 'dhk-displayheading', (p) => <DisplayHeading {...p}>A question.</DisplayHeading>],
  ['FieldNote', 'dhk-fieldnote', (p) => <FieldNote {...p} label="Note">Body</FieldNote>],
  ['LogoMarquee', 'dhk-marquee', (p) => <LogoMarquee {...p} logos={['Ford']} />],
  ['Marker', 'dhk-marker', (p) => <Marker {...p} glyph="plus" />],
  ['NumberedList', 'dhk-numlist', (p) => <NumberedList {...p}>items</NumberedList>],
  ['NumberedItem', 'dhk-numitem', (p) => <NumberedItem {...p} index="01" title="One" />],
  ['OfferCard', 'dhk-offercard', (p) => <OfferCard {...p} index="01" title="Diagnostic" />],
  ['ProcessStep', 'dhk-processstep', (p) => <ProcessStep {...p} index="01" title="Listen" />],
  ['ProgramCard', 'dhk-programcard', (p) => <ProgramCard {...p} index={1} total={3} name="Instrument" />],
  ['SectionMarker', 'dhk-sectionmarker', (p) => <SectionMarker {...p} index="01" label="Approach" />],
  ['SectionIntro', 'dhk-sectionintro', (p) => <SectionIntro {...p} title="Make it visible." />],
  ['Segmented', 'dhk-segmented', (p) => <Segmented {...p} aria-label="View" options={[{ value: 'a', label: 'A' }]} />],
  ['SiteFooter', 'dhk-sitefooter', (p) => <SiteFooter {...p} email="hello@example.com" />],
  ['StatusBar', 'dhk-statusbar', (p) => <StatusBar {...p} status="Available" />],
];

describe('root element contract', () => {
  it.each(cases)('%s forwards its ref and passes className, style, id and data-* to its root', (_name, rootClass, element) => {
    const ref = createRef<HTMLElement>();
    const { container } = render(element({ ref: ref as Ref<never>, id: 'given', className: 'mine', style: { marginTop: 4 }, 'data-testid': 'root' }));
    const root = container.querySelector(`.${rootClass}`);
    expect(root).not.toBeNull();
    expect(ref.current).toBe(root);
    expect(root).toHaveClass(rootClass, 'mine');
    expect(root).toHaveAttribute('id', 'given');
    expect(root).toHaveAttribute('data-testid', 'root');
    expect((root as HTMLElement).style.marginTop).toBe('4px');
  });
});
