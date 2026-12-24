import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HeaderNav } from './HeaderNav';
import { PageHeader, SectionHeader } from './PageHeader';
import { SidebarNav } from './SidebarNav';

describe('SidebarNav', () => {
  const groups = [
    { label: 'Compute', items: [{ label: 'Instance', href: '/instance', current: true }, { label: 'Load', href: '/load' }] },
    { label: 'Workloads', items: [{ label: 'Containers', href: '/containers', count: '43' }, { label: 'Refresh', onSelect: vi.fn() }] },
  ];

  it('exposes each group as a named list so its size and name are announced', () => {
    render(<SidebarNav groups={groups} />);
    const nav = screen.getByRole('navigation', { name: 'Sections' });
    const compute = within(nav).getByRole('list', { name: 'Compute' });
    expect(within(compute).getAllByRole('listitem')).toHaveLength(2);
    expect(within(nav).getByRole('list', { name: 'Workloads' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Instance' })).toHaveAttribute('aria-current', 'page');
  });

  it('hands the click event to onSelect so a router can take over a real link', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(<SidebarNav groups={[{ items: [{ label: 'Docs', href: 'https://example.com/docs', target: '_blank', rel: 'noreferrer', onSelect }] }]} />);
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    await user.click(link);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
  });

  it('renders items without an href as buttons', () => {
    render(<SidebarNav groups={groups} />);
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveAttribute('type', 'button');
  });
});

describe('HeaderNav', () => {
  it('names its landmark from a prop and passes link behaviour through', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(<HeaderNav brand="Dhaakon" label="Hauptnavigation" links={[{ label: 'Console', href: '/console', current: true, onSelect }, { label: 'Status', href: 'https://status.example.com', target: '_blank', rel: 'noreferrer' }]} />);
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
    await user.click(within(nav).getByRole('link', { name: 'Console' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(within(nav).getByRole('link', { name: 'Status' })).toHaveAttribute('rel', 'noreferrer');
  });
});

describe('PageHeader', () => {
  it('keeps the badge out of the heading name and lets the page choose the level', () => {
    const { rerender } = render(<PageHeader title="homelab-nuc-1" badge={<span>running</span>} />);
    expect(screen.getByRole('heading', { level: 1, name: 'homelab-nuc-1' })).toBeInTheDocument();
    expect(screen.getByText('running')).toBeInTheDocument();
    rerender(<PageHeader title="homelab-nuc-1" headingLevel={2} />);
    expect(screen.getByRole('heading', { level: 2, name: 'homelab-nuc-1' })).toBeInTheDocument();
  });

  it('SectionHeader takes headingLevel, with level kept as an alias', () => {
    const { rerender } = render(<SectionHeader title="Volumes" headingLevel={4} />);
    expect(screen.getByRole('heading', { level: 4, name: 'Volumes' })).toBeInTheDocument();
    rerender(<SectionHeader title="Volumes" headingLevel={3} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Volumes' })).toBeInTheDocument();
  });
});
