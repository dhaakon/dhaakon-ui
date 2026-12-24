import { useState } from 'react';
import { DhaakonProvider, Meter, Pagination, Progress, Spinner, Switch, Tab, TabList, TabPanel, Tabs } from '@dhaakon/ui';
import { Exhibit, Pane, Readout, useDomReadout } from './Exhibit';

export function DarkFills() {
  const [page, setPage] = useState(2);
  return (
    <Exhibit
      id="rel-dark-fills"
      title="Fills and selected states in dark theme"
      was="Progress, the spinner arc, the current page and the selected tab's underline were drawn in raw ink: rgb(16, 16, 16) on rgb(13, 13, 12)."
      now="They follow the theme's text colour, so they are as visible in dark as in light."
    >
      <div className="rel-pair">
        <Pane label="0.5 colours, reconstructed">
          <div className="rel-ink" aria-hidden="true">
            <div className="rel-ink__bar"><span /></div>
            <div className="rel-ink__pages"><span /><span className="is-current" /><span /><span /></div>
            <div className="rel-ink__tabs"><span className="is-current" /><span /><span /></div>
          </div>
        </Pane>
        <Pane label="1.0, live">
          <DhaakonProvider theme="dark" disableToasts className="rel-scope">
            <Progress label="Upload" value={62} showValue />
            <Pagination page={page} pageCount={4} onPageChange={setPage} aria-label="Dark theme sample pages" />
            <Tabs defaultValue="logs">
              <TabList aria-label="Dark theme sample tabs">
                <Tab value="logs">Logs</Tab>
                <Tab value="env">Environment</Tab>
              </TabList>
              <TabPanel value="logs"><Spinner label="Loading logs" /></TabPanel>
              <TabPanel value="env">Two variables set.</TabPanel>
            </Tabs>
          </DhaakonProvider>
        </Pane>
      </div>
    </Exhibit>
  );
}

function SchemeScope({ scheme }: { scheme?: 'normal' }) {
  const [ref, value] = useDomReadout<HTMLDivElement>((el) => getComputedStyle(el).colorScheme);
  const id = scheme ? 'rel-scheme-before' : 'rel-scheme-after';
  return (
    <DhaakonProvider theme="dark" disableToasts className="rel-scope">
      <div ref={ref} className="rel-native" style={scheme ? { colorScheme: scheme } : undefined}>
        <label htmlFor={id}>Native date input</label>
        <input id={id} type="date" defaultValue="2026-12-23" />
        <div className="rel-scrollbox" tabIndex={0} role="group" aria-label={scheme ? 'Scrolling sample, 0.5' : 'Scrolling sample, 1.0'}>
          {Array.from({ length: 8 }, (_, i) => <p key={i}>Line {i + 1} of a scrolling region</p>)}
        </div>
        <Readout label="color-scheme, computed">{value}</Readout>
      </div>
    </DhaakonProvider>
  );
}

export function NativeControls() {
  return (
    <Exhibit
      id="rel-color-scheme"
      title="Native controls follow the theme"
      was={<>The stylesheet never set <code>color-scheme</code> for <code>data-theme="dark"</code> or an operating-system dark preference, so native inputs, pickers and scrollbars stayed white.</>}
      now={<>A <code>--dhk-color-scheme</code> token travels with the theme and is applied on every kit root.</>}
    >
      <div className="rel-pair">
        <Pane label="0.5 value, applied to a live scope">
          <SchemeScope scheme="normal" />
        </Pane>
        <Pane label="1.0, live">
          <SchemeScope />
        </Pane>
      </div>
    </Exhibit>
  );
}

function Meters() {
  return (
    <>
      <Meter label="Disk" value={41} warnAt={0.7} criticalAt={0.9} />
      <Meter label="Memory" value={78} warnAt={0.7} criticalAt={0.9} />
      <Meter label="Quota" value={96} warnAt={0.7} criticalAt={0.9} />
    </>
  );
}

export function MeterLevels() {
  const [ref, value] = useDomReadout<HTMLDivElement>((el) =>
    [...el.querySelectorAll('.dhk-meter')].map((meter) => meter.getAttribute('data-level') ?? 'none').join(' · '),
  );
  return (
    <Exhibit
      id="rel-meter"
      title="Meter shows warning and critical"
      was={<>All three fills measured rgb(31, 122, 77): <code>data-level</code> was written on the track while the stylesheet looked for it on the root.</>}
      now="The level is on the root, and the fill changes colour at each threshold."
    >
      <div className="rel-pair">
        <Pane label="0.5, reconstructed">
          <div className="rel-stack rel-v05-meter"><Meters /></div>
        </Pane>
        <Pane label="1.0, live">
          <div className="rel-stack" ref={ref}><Meters /></div>
          <Readout label="data-level, read from each root">{value}</Readout>
        </Pane>
      </div>
    </Exhibit>
  );
}

export function RightToLeft() {
  const [page, setPage] = useState(2);
  const [on, setOn] = useState(true);
  return (
    <Exhibit
      id="rel-rtl"
      title="Right-to-left layouts"
      was="The switch thumb travelled the wrong way, previous and next chevrons pointed backwards, and toast accents, table cells and the toast region were pinned to physical left and right."
      now="Positions are logical properties, and directional glyphs flip with the reading direction."
    >
      <Pane label="1.0, live, in an ar-EG scope">
        <DhaakonProvider locale="ar-EG" disableToasts className="rel-scope">
          <div lang="en" className="rel-stack">
            <Switch isSelected={on} onChange={setOn}>Notifications</Switch>
            <Pagination page={page} pageCount={5} onPageChange={setPage} aria-label="Right-to-left sample pages" />
          </div>
        </DhaakonProvider>
      </Pane>
    </Exhibit>
  );
}
