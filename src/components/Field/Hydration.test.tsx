import { StrictMode, type ReactNode } from 'react';
import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseDate, Time } from '@internationalized/date';
import { I18nProvider } from 'react-aria-components';
import { Button } from '../Button/Button';
import { ButtonGroup } from '../ButtonGroup/ButtonGroup';
import { Toolbar, ToolbarSeparator } from '../Toolbar/Toolbar';
import { Field } from './Field';
import { Input } from '../Input/Input';
import { Textarea } from '../Textarea/Textarea';
import { Checkbox, CheckboxGroup } from '../Checkbox/Checkbox';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Switch } from '../Switch/Switch';
import { Select, SelectItem } from '../Select/Select';
import { ComboBox } from '../ComboBox/ComboBox';
import { MultiSelect } from '../MultiSelect/MultiSelect';
import { Slider } from '../Slider/Slider';
import { NumberField } from '../NumberField/NumberField';
import { SearchField } from '../SearchField/SearchField';
import { DateField, TimeField } from '../DateField/DateField';
import { Calendar, RangeCalendar } from '../Calendar/Calendar';
import { DatePicker, DateRangePicker } from '../DatePicker/DatePicker';
import { ColorField, ColorPicker, ColorSwatch } from '../ColorPicker/ColorPicker';
import { DropZone, FileTrigger } from '../FileInput/FileInput';

/** Every form and action primitive, with the optional parts that generate ids switched on. */
function Everything(): ReactNode {
  return (
    <I18nProvider locale="en-US">
      <Toolbar aria-label="Actions">
        <ButtonGroup label="Range"><Button>1h</Button><Button isPending>24h</Button></ButtonGroup>
        <ToolbarSeparator />
        <Button isDisabled>Stop</Button>
      </Toolbar>
      <Field label="Team" description="Lowercase" isRequired><Input /></Field>
      <Field label="Notes" errorMessage="Too long"><Textarea /></Field>
      <CheckboxGroup label="Services" description="Started with the stack" isRequired defaultValue={['a']}>
        <Checkbox value="a" description="Per-team orgs">Gitea</Checkbox>
        <Checkbox value="b" isIndeterminate>Zulip</Checkbox>
      </CheckboxGroup>
      <RadioGroup label="Target" errorMessage="Pick one">
        <Radio value="a" description="Runs on the NUC">Local</Radio>
        <Radio value="b">AWS</Radio>
      </RadioGroup>
      <Switch labelPosition="start" defaultSelected>Auto-restart</Switch>
      <Select label="Region" defaultValue="a" isRequired><SelectItem id="a">Region {1}</SelectItem></Select>
      <ComboBox label="Service" defaultValue="a"><SelectItem id="a">Alpha</SelectItem></ComboBox>
      <MultiSelect label="Capabilities" options={[{ id: 'a', label: 'Alpha', description: 'First' }]} defaultValue={['a']} />
      <Slider label="Memory" name="memory" defaultValue={40} />
      <Slider<number[]> label="Ports" orientation="vertical" defaultValue={[20, 60]} />
      <NumberField label="Replicas" defaultValue={3} formatOptions={{ style: 'percent' }} />
      <SearchField label="Find" defaultValue="postgres" errorMessage="No match" />
      <DateField label="Start" defaultValue={parseDate('2026-09-01')} />
      <TimeField label="Opens" defaultValue={new Time(9, 30)} />
      <Calendar aria-label="Deploy" defaultValue={parseDate('2026-09-01')} visibleDuration={{ months: 2 }} />
      <RangeCalendar aria-label="Window" defaultValue={{ start: parseDate('2026-09-08'), end: parseDate('2026-09-12') }} />
      <DatePicker label="Deploy on" defaultValue={parseDate('2026-09-01')} />
      <DateRangePicker label="Window" defaultValue={{ start: parseDate('2026-09-08'), end: parseDate('2026-09-12') }} />
      <ColorPicker label="Accent" defaultValue="#ff5a1f" />
      <ColorField label="Hex" defaultValue="#ff5a1f" />
      <ColorSwatch color="#ff5a1f" />
      <DropZone label="Drop logs" description="Up to 20 MB"><FileTrigger><Button>Browse…</Button></FileTrigger></DropZone>
    </I18nProvider>
  );
}

describe('server rendering and hydration', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('renders every form and action primitive to a string', () => {
    const html = renderToString(<Everything />);
    for (const className of ['dhk-btn', 'dhk-toolbar', 'dhk-field', 'dhk-checkbox', 'dhk-radio', 'dhk-switch', 'dhk-select-trigger', 'dhk-combobox-input', 'dhk-slider', 'dhk-numberfield__box', 'dhk-searchfield__box', 'dhk-datefield__box', 'dhk-calendar', 'dhk-colorswatch', 'dhk-dropzone']) {
      expect(html, className).toContain(className);
    }
  });

  it('hydrates the server markup under StrictMode without mismatches or warnings', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const container = document.createElement('div');
    container.innerHTML = renderToString(<StrictMode><Everything /></StrictMode>);
    document.body.append(container);
    const recoverable: unknown[] = [];
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, <StrictMode><Everything /></StrictMode>, { onRecoverableError: (problem) => recoverable.push(problem) });
    });
    // Ids generated on the server must be the ids the client wires up.
    for (const element of container.querySelectorAll('[aria-labelledby], [aria-describedby], label[for]')) {
      for (const attribute of ['aria-labelledby', 'aria-describedby', 'for']) {
        for (const id of (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)) {
          expect(document.getElementById(id), `${attribute}="${id}" on ${element.outerHTML.slice(0, 80)}`).not.toBeNull();
        }
      }
    }
    expect(recoverable).toEqual([]);
    expect(error.mock.calls.map((call) => String(call[0]).slice(0, 160))).toEqual([]);
    expect(warn.mock.calls.map((call) => String(call[0]).slice(0, 160))).toEqual([]);
    await act(async () => root.unmount());
  });
});
