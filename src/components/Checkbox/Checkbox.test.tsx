import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { Checkbox, CheckboxGroup } from './Checkbox';
import { Radio, RadioGroup } from '../Radio/Radio';

describe('Checkbox and Radio labelling', () => {
  it('names a checkbox by its label alone and announces the second line as its description', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox description="Per-team orgs and template repos" onChange={onChange}>Gitea</Checkbox>);
    const checkbox = screen.getByRole('checkbox', { name: 'Gitea' });
    expect(checkbox).toHaveAccessibleName('Gitea');
    expect(checkbox).toHaveAccessibleDescription('Per-team orgs and template repos');
    // The description still belongs to the label: clicking it toggles.
    await user.click(screen.getByText('Per-team orgs and template repos'));
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it('names a radio by its label alone and keeps group messages in its description', () => {
    render(
      <RadioGroup label="Deployment target" description="Billed monthly">
        <Radio value="local" description="Runs on the NUC">Local</Radio>
        <Radio value="aws">AWS</Radio>
      </RadioGroup>,
    );
    const local = screen.getByRole('radio', { name: 'Local' });
    expect(local).toHaveAccessibleName('Local');
    expect(local).toHaveAccessibleDescription('Runs on the NUC Billed monthly');
    expect(screen.getByRole('radio', { name: 'AWS' })).toHaveAccessibleDescription('Billed monthly');
  });

  it('leaves an explicit aria-label in charge and appends to a caller description', () => {
    render(<><p id="note">Needs restart</p><Checkbox aria-label="Enable Gitea" aria-describedby="note" description="Per-team orgs">Gitea</Checkbox></>);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAccessibleName('Enable Gitea');
    expect(checkbox).toHaveAccessibleDescription('Needs restart Per-team orgs');
  });

  it('has no accessibility violations with descriptions, and forwards refs to the label', async () => {
    const checkbox = createRef<HTMLLabelElement>();
    const radio = createRef<HTMLLabelElement>();
    const group = createRef<HTMLDivElement>();
    const { container } = render(
      <>
        <CheckboxGroup ref={group} label="Services"><Checkbox ref={checkbox} value="a" description="One">A</Checkbox></CheckboxGroup>
        <RadioGroup label="Target"><Radio ref={radio} value="b" description="Two">B</Radio></RadioGroup>
      </>,
    );
    expect(checkbox.current).toHaveClass('dhk-checkbox');
    expect(radio.current).toHaveClass('dhk-radio');
    expect(group.current).toHaveClass('dhk-control-group');
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });
});

describe('required groups', () => {
  it('marks a required group label the way Field does, without changing its name', () => {
    render(
      <>
        <CheckboxGroup label="Services" isRequired><Checkbox value="a">A</Checkbox></CheckboxGroup>
        <RadioGroup label="Target" isRequired><Radio value="b">B</Radio></RadioGroup>
        <RadioGroup label="Optional"><Radio value="c">C</Radio></RadioGroup>
      </>,
    );
    expect(screen.getByRole('group', { name: 'Services' }).querySelector('.dhk-label__req')).toHaveTextContent('*');
    expect(screen.getByRole('radiogroup', { name: 'Target' }).querySelector('.dhk-label__req')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('radiogroup', { name: 'Optional' }).querySelector('.dhk-label__req')).toBeNull();
  });
});
