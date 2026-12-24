import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseDate } from '@internationalized/date';
import { SearchField } from '../SearchField/SearchField';
import { Select, SelectItem } from '../Select/Select';
import { ComboBox } from '../ComboBox/ComboBox';
import { MultiSelect } from '../MultiSelect/MultiSelect';
import { NumberField } from '../NumberField/NumberField';
import { DateField, TimeField } from '../DateField/DateField';
import { DatePicker } from '../DatePicker/DatePicker';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Checkbox, CheckboxGroup } from '../Checkbox/Checkbox';
import { Switch } from '../Switch/Switch';
import { Slider } from '../Slider/Slider';
import { ColorField } from '../ColorPicker/ColorPicker';

/**
 * The stylesheet and the components meet at selectors. jsdom does no layout,
 * but it parses CSS and can say whether a selector matches what a component
 * actually rendered — which is exactly how the form states went missing: the
 * rules existed, and pointed at elements that never carried the attribute.
 * Appearance itself is checked in a real browser.
 */
const sheets = ['controls.css', 'controls-2.css'].map((file) => readFileSync(resolve(__dirname, '../../styles', file), 'utf8'));
const MINE = /\.dhk-(checkbox|radio|switch|select-trigger|listbox|combobox-input|slider|dateinput|datefield|datesegment|daterange|field-trigger|calendar|numberfield|searchfield|control-)/;

let rules: CSSStyleRule[] = [];
let forced: CSSStyleRule[] = [];

beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = sheets.join('\n');
  document.head.append(style);
  const all = [...style.sheet!.cssRules];
  rules = all.filter((rule): rule is CSSStyleRule => 'selectorText' in rule);
  forced = all
    .filter((rule): rule is CSSMediaRule => 'conditionText' in rule && (rule as CSSMediaRule).conditionText.includes('forced-colors'))
    .flatMap((rule) => [...rule.cssRules] as CSSStyleRule[]);
});

/** The rule written with exactly this selector (whitespace-insensitive). */
function rule(selector: string, among = rules): CSSStyleRule {
  const wanted = selector.replace(/\s+/g, ' ');
  const found = among.find((candidate) => candidate.selectorText.split(',').map((part) => part.trim().replace(/\s+/g, ' ')).includes(wanted));
  if (!found) throw new Error(`No rule for selector: ${selector}`);
  return found;
}
const matches = (element: Element | null, selector: string) => element != null && element.matches(selector);

describe('form state selectors match what the components render', () => {
  it('invalid: every field kind has a rule that reaches its bordered element', async () => {
    const { container } = render(
      <>
        <Select label="Select" errorMessage="Bad"><SelectItem id="a">A</SelectItem></Select>
        <MultiSelect label="Multi" errorMessage="Bad" options={[{ id: 'a', label: 'A' }]} />
        <ComboBox label="Combo" errorMessage="Bad"><SelectItem id="a">A</SelectItem></ComboBox>
        <NumberField label="Number" errorMessage="Bad" />
        <SearchField label="Search" errorMessage="Bad" />
        <ColorField label="Colour" errorMessage="Bad" />
        <DateField label="Date" errorMessage="Bad" />
        <TimeField label="Time" errorMessage="Bad" />
        <DatePicker label="Picker" errorMessage="Bad" />
        <RadioGroup label="Radios" errorMessage="Bad"><Radio value="a">A</Radio></RadioGroup>
        <CheckboxGroup label="Checks" errorMessage="Bad"><Checkbox value="a">A</Checkbox></CheckboxGroup>
      </>,
    );
    const cases: [string, Element[]][] = [
      ['.dhk-select-trigger[data-invalid]', [...container.querySelectorAll('.dhk-select-trigger')]],
      ['.dhk-combobox-input[data-invalid]', [...container.querySelectorAll('.dhk-combobox-input')]],
      ['.dhk-numberfield__box[data-invalid]', [...container.querySelectorAll('.dhk-numberfield__box')]],
      ['.dhk-searchfield__box[data-invalid]', [...container.querySelectorAll('.dhk-searchfield__box')]],
      ['.dhk-datefield__box[data-invalid]', [...container.querySelectorAll('.dhk-datefield__box')]],
      ['.dhk-radio[data-invalid] .dhk-radio__dot', [...container.querySelectorAll('.dhk-radio__dot')]],
      ['.dhk-checkbox[data-invalid] .dhk-checkbox__box', [...container.querySelectorAll('.dhk-checkbox__box')]],
    ];
    expect(container.querySelectorAll('.dhk-select-trigger')).toHaveLength(2);
    expect(container.querySelectorAll('.dhk-searchfield__box')).toHaveLength(2);
    expect(container.querySelectorAll('.dhk-datefield__box')).toHaveLength(3);
    for (const [selector, elements] of cases) {
      expect(rule(selector).style.borderColor, selector).toBe('var(--dhk-danger)');
      expect(elements.length, selector).toBeGreaterThan(0);
      for (const element of elements) expect(matches(element, selector), `${selector} does not match ${element.outerHTML.slice(0, 120)}`).toBe(true);
    }
  });

  it('disabled: every boxed field has a rule that reaches its box', () => {
    const { container } = render(
      <>
        <Select label="Select" isDisabled><SelectItem id="a">A</SelectItem></Select>
        <ComboBox label="Combo" isDisabled><SelectItem id="a">A</SelectItem></ComboBox>
        <NumberField label="Number" isDisabled />
        <SearchField label="Search" isDisabled />
        <DateField label="Date" isDisabled />
        <DatePicker label="Picker" isDisabled />
        <Slider label="Slider" isDisabled />
      </>,
    );
    for (const [selector, property] of [
      ['.dhk-select-trigger[data-disabled]', 'opacity'],
      ['.dhk-combobox-input[data-disabled]', 'opacity'],
      ['.dhk-numberfield__box[data-disabled]', 'opacity'],
      ['.dhk-searchfield__box[data-disabled]', 'opacity'],
      ['.dhk-datefield__box[data-disabled]', 'opacity'],
      ['.dhk-slider[data-disabled]', 'opacity'],
    ] as const) {
      expect(Number(rule(selector).style.getPropertyValue(property)), selector).toBeLessThan(1);
      const base = selector.slice(0, selector.indexOf('['));
      const elements = [...container.querySelectorAll(base)];
      expect(elements.length, selector).toBeGreaterThan(0);
      for (const element of elements) expect(matches(element, selector), selector).toBe(true);
    }
  });

  it('focus: the date box rule reaches a plain DateField, not only the pickers', async () => {
    const user = userEvent.setup();
    const { container } = render(<DateField label="Date" defaultValue={parseDate('2026-09-01')} />);
    await user.tab();
    expect(rule('.dhk-datefield__box[data-focus-within]')).toBeDefined();
    expect(matches(container.querySelector('.dhk-datefield__box'), '.dhk-datefield__box[data-focus-within]')).toBe(true);
  });

  it('empty search: the rule that hides the clear button matches only while there is nothing to clear', async () => {
    const user = userEvent.setup();
    const { container } = render(<SearchField label="Find" />);
    const hide = rule('.dhk-field[data-empty] .dhk-searchfield__clear');
    expect(hide.style.display).toBe('none');
    const clear = container.querySelector('.dhk-searchfield__clear');
    expect(matches(clear, hide.selectorText)).toBe(true);
    await user.type(screen.getByRole('searchbox'), 'redis');
    expect(matches(clear, hide.selectorText)).toBe(false);
  });

  it('switch: label-first layout is a stylesheet rule and the thumb travels along the inline axis', () => {
    const { container } = render(<Switch labelPosition="start" defaultSelected>Auto-restart</Switch>);
    const start = rule(".dhk-switch[data-label-position='start']");
    expect(start.style.gridTemplateColumns).toBe('1fr auto');
    expect(matches(container.querySelector('.dhk-switch'), start.selectorText)).toBe(true);
    // A physical translateX sent the "on" thumb out of the track in RTL.
    const on = rule('.dhk-switch[data-selected] .dhk-switch__thumb').style;
    expect(on.marginInlineStart).toBe('1.1rem');
    expect(rules.filter((candidate) => candidate.selectorText.includes('.dhk-switch__thumb') && candidate.style.transform)).toEqual([]);
  });

  it('slider: vertical orientation has track, rail, fill and thumb rules that match', () => {
    const { container } = render(<Slider label="Level" orientation="vertical" defaultValue={40} />);
    for (const selector of [
      ".dhk-slider[data-orientation='vertical']",
      ".dhk-slider__track[data-orientation='vertical']",
      ".dhk-slider__track[data-orientation='vertical'] .dhk-slider__fill",
      ".dhk-slider__track[data-orientation='vertical'] .dhk-slider__thumb",
    ]) {
      expect(rule(selector), selector).toBeDefined();
      expect(container.querySelector(selector), selector).not.toBeNull();
    }
    expect(rule(".dhk-slider__track[data-orientation='vertical']::before")).toBeDefined();
  });

  it('text inputs inside a bordered box do not draw a second focus ring', () => {
    for (const selector of [
      '.dhk-combobox-input input:focus-visible',
      '.dhk-numberfield__box input:focus-visible',
      '.dhk-searchfield__box input:focus-visible',
      '.dhk-dateinput .dhk-datesegment:focus-visible',
    ]) expect(rule(selector).style.outline, selector).toMatch(/none/);
  });

  it('narrow fields: inputs may shrink and the small buttons keep a 24px target', () => {
    for (const selector of ['.dhk-combobox-input input', '.dhk-searchfield__box input']) {
      expect(parseFloat(rule(selector).style.minWidth), selector).toBe(0);
    }
    for (const selector of ['.dhk-combobox-input__btn', '.dhk-searchfield__clear']) {
      expect(rule(selector).style.minWidth, selector).toBe('1.5rem');
      expect(rule(selector).style.minHeight, selector).toBe('1.5rem');
    }
  });
});

describe('theme and contrast modes', () => {
  it('uses semantic tokens, not the raw ink/paper palette, so states survive the dark theme', () => {
    const offenders = [...rules, ...forced]
      .filter((candidate) => MINE.test(candidate.selectorText) && /--dhk-(ink|paper)\b/.test(candidate.style.cssText))
      .map((candidate) => candidate.selectorText);
    expect(offenders).toEqual([]);
  });

  it('draws selection with system colours under forced colours', () => {
    const fill = (selector: string) => rule(selector, forced).style.background || rule(selector, forced).style.backgroundColor;
    for (const selector of [
      '.dhk-checkbox[data-selected] .dhk-checkbox__box',
      '.dhk-checkbox[data-indeterminate] .dhk-checkbox__box',
      '.dhk-radio[data-selected] .dhk-radio__dot',
      '.dhk-switch[data-selected] .dhk-switch__track',
      '.dhk-listbox__item[data-selected]',
      '.dhk-slider__fill',
      '.dhk-datesegment[data-focused]',
      '.dhk-calendar__cell[data-selected]',
    ]) expect(fill(selector), selector).toMatch(/^highlight$/i);
    // The check mark is hidden by `color: transparent`, which forced colours
    // override — it has to be hidden some other way on an unchecked box.
    expect(rule('.dhk-checkbox__box svg', forced).style.visibility).toBe('hidden');
    expect(rule('.dhk-checkbox[data-selected] .dhk-checkbox__box svg', forced).style.visibility).toBe('visible');
    // The switch thumb and the radio's inner dot must contrast with their fill.
    expect(rule('.dhk-switch__thumb', forced).style.background).toMatch(/^buttontext$/i);
    expect(rule('.dhk-switch[data-selected] .dhk-switch__thumb', forced).style.background).toMatch(/^highlighttext$/i);
    expect(rule('.dhk-radio__dot::after', forced).style.background).toMatch(/^highlighttext$/i);
  });

  it('keeps a focus mark on boxed fields when forced colours remove their box-shadow', () => {
    for (const selector of [
      '.dhk-combobox-input:focus-within',
      '.dhk-numberfield__box:focus-within',
      '.dhk-searchfield__box:focus-within',
      '.dhk-datefield__box[data-focus-within]',
    ]) expect(rule(selector, forced).style.outline, selector).toMatch(/highlight/i);
  });

  it('shows the keyboard position on a selected listbox option', () => {
    const ring = rule('.dhk-listbox__item[data-focus-visible]');
    expect(ring.style.outline).toContain('var(--dhk-focus)');
    // It must come after the selected fill it has to show on top of.
    expect(rules.indexOf(ring)).toBeGreaterThan(rules.indexOf(rule('.dhk-listbox__item[data-selected]')));
  });
});
