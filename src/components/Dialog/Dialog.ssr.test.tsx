import { type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Accordion, AccordionItem } from '../Accordion/Accordion';
import { Alert } from '../Alert/Alert';
import { Avatar, AvatarGroup } from '../Avatar/Avatar';
import { Breadcrumb, Breadcrumbs } from '../Breadcrumbs/Breadcrumbs';
import { Button } from '../Button/Button';
import { DataCell, DataColumn, DataRow, DataTable, DataTableBody, DataTableHeader, SelectionColumn } from '../DataTable/DataTable';
import { Drawer } from '../Drawer/Drawer';
import { GridList, GridListItem } from '../GridList/GridList';
import { Logo } from '../Logo/Logo';
import { Menu, MenuItem } from '../Menu/Menu';
import { Meter } from '../Meter/Meter';
import { Modal } from '../Modal/Modal';
import { Pagination } from '../Pagination/Pagination';
import { Popover } from '../Popover/Popover';
import { Progress, ProgressRing } from '../Progress/Progress';
import { Table } from '../Table/Table';
import { Tab, TabList, TabPanel, Tabs } from '../Tabs/Tabs';
import { Tag, TagGroup, TagList } from '../Tag/Tag';
import { ToastProvider } from '../Toast/Toast';
import { Tooltip } from '../Tooltip/Tooltip';
import { Dialog } from './Dialog';

afterEach(() => vi.restoreAllMocks());

/**
 * Render with no `window` and no `document`: what a server or a static build
 * sees. (The shared setup file needs jsdom, so this file cannot simply run in
 * the node environment.)
 */
function renderOnServer(node: ReactElement): string {
  vi.stubGlobal('window', undefined);
  vi.stubGlobal('document', undefined);
  try {
    return renderToString(node);
  } finally {
    vi.unstubAllGlobals();
  }
}

describe('server rendering', () => {
  it('renders the closed overlays and their triggers without touching the DOM', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderOnServer(
      <ToastProvider>
        <Dialog isOpen={false} onOpenChange={() => {}} title="Spawn agent">Body</Dialog>
        <Modal trigger={<Button>Open modal</Button>} title="Modal">Body</Modal>
        <Drawer trigger={<Button>Open drawer</Button>} title="Drawer">Body</Drawer>
        <Popover trigger={<Button>Open popover</Button>} aria-label="Filters">Body</Popover>
        <Menu trigger={<Button>Open menu</Button>}><MenuItem id="a">Rename</MenuItem></Menu>
        <Tooltip content="Hint"><Button>Hover</Button></Tooltip>
      </ToastProvider>,
    );
    for (const label of ['Open modal', 'Open drawer', 'Open popover', 'Open menu', 'Hover']) expect(html).toContain(label);
    expect(html).toContain('<dialog');
    expect(html).toContain('aria-label="Notifications"');
    // Closed overlays are not in the server markup, so nothing can mismatch on hydration.
    expect(html).not.toContain('Rename');
    expect(error).not.toHaveBeenCalled();
  });

  it('renders collections, feedback and display components to complete markup', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderOnServer(
      <>
        <Breadcrumbs><Breadcrumb href="/a">Console</Breadcrumb><Breadcrumb>brain</Breadcrumb></Breadcrumbs>
        <Tabs defaultValue="a"><TabList aria-label="Views"><Tab value="a">One</Tab><Tab value="b">Two</Tab></TabList><TabPanel value="a">First panel</TabPanel><TabPanel value="b">Second panel</TabPanel></Tabs>
        <Accordion defaultExpandedKeys={['a']}><AccordionItem id="a" title="Compute">Eight cores</AccordionItem></Accordion>
        <TagGroup label="Services" onRemove={() => {}}><TagList><Tag id="brain">brain</Tag></TagList></TagGroup>
        <GridList aria-label="Services" selectionMode="multiple"><GridListItem id="zulip">zulip</GridListItem></GridList>
        <DataTable aria-label="Ports" selectionMode="multiple">
          <DataTableHeader><SelectionColumn /><DataColumn isRowHeader allowsSorting>Service</DataColumn></DataTableHeader>
          <DataTableBody><DataRow id="gitea" selectable><DataCell>gitea</DataCell></DataRow></DataTableBody>
        </DataTable>
        <Table columns={[{ key: 'name', header: 'Name' }]} data={[{ name: 'grafana' }]} />
        <Pagination page={2} pageCount={9} onPageChange={() => {}} />
        <Meter label="Disk" value={78} /><Progress label="Indexing" value={19} /><ProgressRing aria-label="Ring" isIndeterminate />
        <Alert tone="danger" title="Build failed" onClose={() => {}} />
        <AvatarGroup max={1}><Avatar name="Ada Lovelace" status="online" /><Avatar name="Grace Hopper" /></AvatarGroup>
        <Logo markOnly />
      </>,
    );
    for (const text of ['Console', 'First panel', 'Eight cores', 'brain', 'zulip', 'gitea', 'grafana', 'Page 2 of 9', 'Build failed', '+1']) {
      expect(html, text).toContain(text);
    }
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('data-level="warning"');
    expect(html).toContain('aria-label="Ada Lovelace, online"');
    expect(error).not.toHaveBeenCalled();
  });
});
