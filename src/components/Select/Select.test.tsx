import { createRef, useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from 'react-aria-components';
import { renderBeforeReset } from '../../../tests/formReset';
import { Select, SelectItem } from './Select';
import { ComboBox } from '../ComboBox/ComboBox';

describe('SelectItem text', () => {
  it('shows the selected label when an option mixes text and expressions', async () => {
    const user = userEvent.setup();
    const region = 3;
    render(
      <Select label="Region" defaultValue="r3">
        <SelectItem id="r3">Region {region}</SelectItem>
        <SelectItem id="count">{42}</SelectItem>
        <SelectItem id="rich"><b>eu</b>-west <i aria-hidden>●</i></SelectItem>
      </Select>,
    );
    const trigger = screen.getByRole('button', { name: /Region/ });
    // `Region {region}` is an array of children, not a string: the trigger used to go blank.
    expect(trigger).toHaveTextContent('Region 3');
    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: '42' }));
    expect(trigger).toHaveTextContent('42');
    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: /eu-west/ }));
    expect(trigger).toHaveTextContent('eu-west ●');
  });

  it('supports typeahead on derived text and lets textValue override it', async () => {
    const user = userEvent.setup();
    render(
      <Select label="Region">
        <SelectItem id="a">Alpha {1}</SelectItem>
        <SelectItem id="b" textValue="Zulu">Bravo {2}</SelectItem>
      </Select>,
    );
    const trigger = screen.getByRole('button', { name: /Region/ });
    await user.click(trigger);
    await user.keyboard('z{Enter}');
    expect(trigger).toHaveTextContent('Zulu');
  });
});

describe('Select contract', () => {
  it('takes value / defaultValue / onChange like the other form controls', async () => {
    const user = userEvent.setup();
    const seen = vi.fn();
    function Example() {
      const [value, setValue] = useState<string | null>('b');
      return (
        <Select label="Region" value={value} onChange={(key) => { seen(key); setValue(key as string | null); }}>
          <SelectItem id="a">Alpha</SelectItem>
          <SelectItem id="b">Bravo</SelectItem>
        </Select>
      );
    }
    render(<Example />);
    const trigger = screen.getByRole('button', { name: /Region/ });
    expect(trigger).toHaveTextContent('Bravo');
    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'Alpha' }));
    expect(seen).toHaveBeenLastCalledWith('a');
    expect(trigger).toHaveTextContent('Alpha');
  });

  it('submits and resets with its form', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Deploy">
        <Select label="Region" name="region" defaultValue="a">
          <SelectItem id="a">Alpha</SelectItem>
          <SelectItem id="b">Bravo</SelectItem>
        </Select>
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole('form') as HTMLFormElement;
    const trigger = screen.getByRole('button', { name: /Region/ });
    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'Bravo' }));
    expect(new FormData(form).get('region')).toBe('b');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(trigger).toHaveTextContent('Alpha');
    expect(new FormData(form).get('region')).toBe('a');
  });

  it('submits its default after a reset in the browser, where React renders before the controls are reset', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Deploy">
        <Select label="Region" name="region" defaultValue="a">
          <SelectItem id="a">Alpha</SelectItem>
          <SelectItem id="b">Bravo</SelectItem>
        </Select>
        <Select label="Zone" name="zone"><SelectItem id="z">Zone 1</SelectItem></Select>
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    renderBeforeReset(form);
    const values = () => Object.fromEntries(new FormData(form));
    expect(values()).toEqual({ region: 'a', zone: '' });
    await user.click(screen.getByRole('button', { name: /Region/ }));
    await user.click(screen.getByRole('option', { name: 'Bravo' }));
    await user.click(screen.getByRole('button', { name: /Zone/ }));
    await user.click(screen.getByRole('option', { name: 'Zone 1' }));
    expect(values()).toEqual({ region: 'b', zone: 'z' });
    // Twice, because the first reset leaves the options untouched by script again.
    for (const _ of [1, 2]) {
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      expect(screen.getByRole('button', { name: /Region/ })).toHaveTextContent('Alpha');
      expect(values()).toEqual({ region: 'a', zone: '' });
    }
  });

  it.each([
    { name: 'goes back to its first value', follows: true, expected: 'a' },
    { name: 'keeps the value of a parent that ignores the reset', follows: false, expected: 'b' },
  ])('when controlled $name', async ({ follows, expected }) => {
    const user = userEvent.setup();
    function Form() {
      const [region, setRegion] = useState<string | number | null>('a');
      return (
        <form aria-label="Deploy">
          <Select label="Region" name="region" value={region} onChange={(next) => { if (!frozen) setRegion(next); }}>
            <SelectItem id="a">Alpha</SelectItem>
            <SelectItem id="b">Bravo</SelectItem>
          </Select>
          <button type="reset">Reset</button>
        </form>
      );
    }
    let frozen = false;
    render(<Form />);
    const form = screen.getByRole<HTMLFormElement>('form');
    renderBeforeReset(form);
    await user.click(screen.getByRole('button', { name: /Region/ }));
    await user.click(screen.getByRole('option', { name: 'Bravo' }));
    frozen = !follows;
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('button', { name: /Region/ })).toHaveTextContent(expected === 'a' ? 'Alpha' : 'Bravo');
    expect(new FormData(form).get('region')).toBe(expected);
  });

  it('marks the trigger itself invalid for styling, for an explicit error and for native validation', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Select label="Region" errorMessage="Choose a region"><SelectItem id="a">Alpha</SelectItem></Select>);
    // The stylesheet keys the red border off the trigger's data-invalid; React
    // Aria only puts it on the wrapper, so the border never showed.
    expect(screen.getByRole('button', { name: /Region/ })).toHaveAttribute('data-invalid', 'true');
    rerender(<Select label="Region"><SelectItem id="a">Alpha</SelectItem></Select>);
    expect(screen.getByRole('button', { name: /Region/ })).not.toHaveAttribute('data-invalid');
    rerender(<form><Select label="Region" name="region" isRequired><SelectItem id="a">Alpha</SelectItem></Select><button type="submit">Go</button></form>);
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByRole('button', { name: /Region/ })).toHaveAttribute('data-invalid', 'true');
  });

  it('uses the localized placeholder unless one is given', () => {
    const { rerender } = render(<I18nProvider locale="fr-FR"><Select label="Région"><SelectItem id="a">Alpha</SelectItem></Select></I18nProvider>);
    const trigger = screen.getByRole('button', { name: /Région/ });
    expect(trigger).toHaveTextContent('Sélectionner un élément');
    expect(trigger).not.toHaveTextContent('Select');
    rerender(<I18nProvider locale="fr-FR"><Select label="Région" placeholder="Choisir"><SelectItem id="a">Alpha</SelectItem></Select></I18nProvider>);
    expect(trigger).toHaveTextContent('Choisir');
  });

  it('shows the required mark and forwards its ref to the field root', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Select ref={ref} label="Region" isRequired><SelectItem id="a">Alpha</SelectItem></Select>);
    expect(ref.current).toHaveClass('dhk-field');
    const mark = ref.current!.querySelector('.dhk-label__req');
    expect(mark).toHaveTextContent('*');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ComboBox contract', () => {
  it('takes value / onChange, filters as you type and exposes its input', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const inputRef = createRef<HTMLInputElement>();
    const ref = createRef<HTMLDivElement>();
    render(
      <ComboBox ref={ref} inputRef={inputRef} label="Service" defaultValue="b" onChange={onChange} isRequired>
        <SelectItem id="a">Alpha</SelectItem>
        <SelectItem id="b">Bravo</SelectItem>
      </ComboBox>,
    );
    const input = screen.getByRole('combobox', { name: /Service/ });
    expect(inputRef.current).toBe(input);
    expect(ref.current).toHaveClass('dhk-field');
    expect(ref.current!.querySelector('.dhk-label__req')).not.toBeNull();
    expect(input).toHaveValue('Bravo');
    await user.clear(input);
    await user.type(input, 'al');
    expect(screen.queryByRole('option', { name: 'Bravo' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'Alpha' }));
    expect(onChange).toHaveBeenLastCalledWith('a');
    expect(input).toHaveValue('Alpha');
  });

  it('says so when nothing matches, without being asked twice', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ComboBox label="Service" emptyText="No container matches."><SelectItem id="a">Alpha</SelectItem></ComboBox>);
    // `emptyText` used to need `allowsEmptyCollection` as well, or the popover
    // simply closed and the message was never rendered.
    await user.type(screen.getByRole('combobox'), 'zzz');
    expect(await screen.findByText('No container matches.')).toBeVisible();
    unmount();
    render(<ComboBox label="Service"><SelectItem id="a">Alpha</SelectItem></ComboBox>);
    await user.type(screen.getByRole('combobox'), 'zzz');
    expect(await screen.findByText('No matches')).toBeVisible();
  });

  it('keeps the popover closed on no match when free text is allowed or the message is removed', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ComboBox label="Tag" allowsCustomValue><SelectItem id="a">Alpha</SelectItem></ComboBox>);
    await user.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    unmount();
    render(<ComboBox label="Tag" emptyText={null}><SelectItem id="a">Alpha</SelectItem></ComboBox>);
    await user.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('marks its box invalid and disabled so the stylesheet can show both', () => {
    const { container, rerender } = render(<ComboBox label="Service" errorMessage="Unknown service"><SelectItem id="a">Alpha</SelectItem></ComboBox>);
    expect(container.querySelector('.dhk-combobox-input')).toHaveAttribute('data-invalid', 'true');
    rerender(<ComboBox label="Service" isDisabled><SelectItem id="a">Alpha</SelectItem></ComboBox>);
    expect(container.querySelector('.dhk-combobox-input')).toHaveAttribute('data-disabled', 'true');
    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});
