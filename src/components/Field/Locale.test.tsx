import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { parseDate } from '@internationalized/date';
import { I18nProvider } from 'react-aria-components';
import { DhaakonProvider } from '../Provider/DhaakonProvider';
import { Calendar } from '../Calendar/Calendar';
import { NumberField } from '../NumberField/NumberField';
import { SearchField } from '../SearchField/SearchField';
import { ComboBox } from '../ComboBox/ComboBox';
import { SelectItem } from '../Select/Select';
import { DatePicker, DateRangePicker } from '../DatePicker/DatePicker';
import { MultiSelect } from '../MultiSelect/MultiSelect';

/**
 * React Aria names its built-in buttons in the user's language. These controls
 * used to pass their own English `aria-label`, which wins over React Aria's and
 * left "Previous month", "Decrease", "Clear search", "Show suggestions" and
 * "Open calendar" in every locale.
 */
describe('built-in control labels follow the locale', () => {
  it('names the calendar navigation in French', () => {
    render(<I18nProvider locale="fr-FR"><Calendar aria-label="Date" defaultValue={parseDate('2026-09-01')} /></I18nProvider>);
    const calendar = screen.getByRole('application');
    const [previous, next] = [...calendar.querySelectorAll<HTMLElement>('.dhk-calendar__nav')];
    expect(previous).toHaveAccessibleName('Précédent');
    expect(next).toHaveAccessibleName('Suivant');
  });

  it('names number steppers in French and ties them to the field label', () => {
    render(<I18nProvider locale="fr-FR"><NumberField label="Répliques" defaultValue={1} /></I18nProvider>);
    const group = screen.getByRole('group');
    const [decrement, increment] = within(group).getAllByRole('button', { hidden: true });
    expect(decrement).toHaveAccessibleName('Diminuer Répliques');
    expect(increment).toHaveAccessibleName('Augmenter Répliques');
  });

  it('names the search clear button in French', () => {
    render(<I18nProvider locale="fr-FR"><SearchField label="Chercher" defaultValue="postgres" /></I18nProvider>);
    expect(screen.getByRole('button', { hidden: true })).toHaveAccessibleName('Effacer la recherche');
  });

  it('names the combobox button in French and ties it to the field label', () => {
    render(<I18nProvider locale="fr-FR"><ComboBox label="Service"><SelectItem id="a">Alpha</SelectItem></ComboBox></I18nProvider>);
    expect(screen.getByRole('button', { hidden: true })).toHaveAccessibleName('Afficher les suggestions Service');
  });

  it('names the date picker buttons in French and ties them to the field label', () => {
    render(<I18nProvider locale="fr-FR"><DatePicker label="Jour" /><DateRangePicker label="Fenêtre" /></I18nProvider>);
    const [single, range] = screen.getAllByRole('button');
    expect(single).toHaveAccessibleName('Calendrier Jour');
    expect(range).toHaveAccessibleName('Calendrier Fenêtre');
  });

  it('names the MultiSelect clear button in the locale and lets the visible help be translated or removed', async () => {
    const user = userEvent.setup();
    const options = [{ id: 'a', label: 'Alpha' }];
    const { rerender } = render(
      <I18nProvider locale="fr-FR">
        <MultiSelect label="Services" options={options} searchLabel="Chercher un service" instructions="Échap efface la recherche." />
      </I18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: /Services/ }));
    const search = screen.getByRole('searchbox', { name: 'Chercher un service' });
    await user.type(search, 'a');
    expect(within(search.closest('.dhk-multiselect__search')!).getByRole('button', { hidden: true })).toHaveAccessibleName('Effacer la recherche');
    expect(screen.getByText('Échap efface la recherche.')).toBeVisible();
    expect(screen.queryByText(/Escape clears/)).not.toBeInTheDocument();
    rerender(<I18nProvider locale="fr-FR"><MultiSelect label="Services" options={options} instructions={null} /></I18nProvider>);
    expect(document.querySelector('.dhk-multiselect__hint')).toBeNull();
  });

  it('formats and parses numbers through the provider locale', async () => {
    const user = userEvent.setup();
    render(
      <DhaakonProvider locale="de-DE" disableToasts>
        <form aria-label="Quota"><NumberField label="Kontingent" name="quota" defaultValue={1234.5} /></form>
      </DhaakonProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Kontingent' });
    expect(input).toHaveValue('1.234,5');
    await user.clear(input);
    await user.type(input, '2.500,25');
    await user.tab();
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('quota')).toBe('2500.25');
  });
});
