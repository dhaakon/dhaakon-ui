import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Tabs, TabList, Tab, TabPanel, type TabsProps } from './Tabs';

function Example(props: Omit<TabsProps, 'children'>) {
  return <Tabs {...props}><TabList aria-label="Research views"><Tab value="overview">Overview</Tab><Tab value="locked" isDisabled>Locked</Tab><Tab value="runs">Runs</Tab></TabList><TabPanel value="overview">Overview content</TabPanel><TabPanel value="locked">Locked content</TabPanel><TabPanel value="runs">Runs content</TabPanel></Tabs>;
}

describe('Tabs', () => {
  it('selects the first enabled tab without requiring defaultValue', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const first = screen.getByRole('tab', { name: 'Overview' });
    expect(first).toHaveAttribute('aria-selected', 'true');
    await user.tab();
    expect(first).toHaveFocus();
  });

  it('skips disabled tabs and supports Home and End', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Runs' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Runs content');
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Runs' })).toHaveFocus();
  });

  it('leaves controlled selection to the parent', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(<Example value="overview" onChange={change} />);
    await user.click(screen.getByRole('tab', { name: 'Runs' }));
    expect(change).toHaveBeenCalledWith('runs');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Overview content');
    rerender(<Example value="runs" onChange={change} />);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Runs content');
  });

  it('supports vertical manual activation', async () => {
    const user = userEvent.setup();
    render(<Example orientation="vertical" keyboardActivation="manual" />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('tab', { name: 'Runs' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Overview content');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Runs content');
  });

  it('can be named by a visible heading and passes DOM attributes through', () => {
    render(
      <>
        <h2 id="views-heading">Research views</h2>
        <Tabs id="views" data-testid="tabs" defaultValue="runs">
          <TabList aria-labelledby="views-heading"><Tab value="overview" data-testid="first">Overview</Tab><Tab value="runs">Runs</Tab></TabList>
          <TabPanel value="overview">Overview content</TabPanel>
          <TabPanel value="runs" data-testid="panel">Runs content</TabPanel>
        </Tabs>
      </>,
    );
    expect(screen.getByRole('tablist', { name: 'Research views' })).toBeInTheDocument();
    expect(screen.getByTestId('tabs')).toHaveAttribute('id', 'views');
    expect(screen.getByTestId('first')).toHaveAttribute('role', 'tab');
    expect(screen.getByTestId('panel')).toHaveTextContent('Runs content');
  });

  it('names the tab list with aria-label, like every other unlabelled control in the kit', () => {
    render(<Tabs><TabList aria-label="Research views"><Tab value="overview">Overview</Tab></TabList><TabPanel value="overview">Overview content</TabPanel></Tabs>);
    expect(screen.getByRole('tablist', { name: 'Research views' })).toBeInTheDocument();
  });

  it('keeps every panel mounted when asked, so a half-filled form survives a tab switch', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <TabList aria-label="Steps"><Tab value="a">One</Tab><Tab value="b">Two</Tab></TabList>
        <TabPanel value="a" shouldForceMount><input aria-label="Name" /></TabPanel>
        <TabPanel value="b" shouldForceMount>Second</TabPanel>
      </Tabs>,
    );
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'brain');
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Second');
    await user.click(screen.getByRole('tab', { name: 'One' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('brain');
  });
});
