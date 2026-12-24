import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';
import { Tag, TagGroup, TagList } from './Tag';

describe('TagGroup', () => {
  it('names the tag list with its label and describes it with its description', () => {
    render(
      <TagGroup label="Filtered services" description="Backspace removes a tag.">
        <TagList>
          <Tag id="brain">brain</Tag>
        </TagList>
      </TagGroup>,
    );
    const grid = screen.getByRole('grid', { name: 'Filtered services' });
    expect(grid).toHaveAccessibleDescription('Backspace removes a tag.');
  });

  it('shows an error message in place of the description', () => {
    render(
      <TagGroup label="Recipients" description="Up to five." errorMessage="Too many recipients.">
        <TagList>
          <Tag id="a">ada</Tag>
        </TagList>
      </TagGroup>,
    );
    expect(screen.getByRole('grid', { name: 'Recipients' })).toHaveAccessibleDescription('Too many recipients.');
    expect(screen.queryByText('Up to five.')).not.toBeInTheDocument();
  });

  it('derives textValue from plain-text tags without a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <TagGroup label="Services">
        <TagList>
          <Tag id="brain">brain</Tag>
        </TagList>
      </TagGroup>,
    );
    expect(warn).not.toHaveBeenCalled();
    expect(screen.getByRole('row', { name: 'brain' })).toBeInTheDocument();
  });

  it('names each remove button after its tag, in the active locale', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(
      <I18nProvider locale="fr-FR">
        <TagGroup label="Services" onRemove={onRemove}>
          <TagList>
            <Tag id="brain">brain</Tag>
            <Tag id="zulip">zulip</Tag>
          </TagList>
        </TagGroup>
      </I18nProvider>,
    );
    // React Aria's own label is translated and points at the tag: "Supprimer brain".
    const remove = screen.getByRole('button', { name: 'Supprimer brain' });
    await user.click(remove);
    expect(onRemove).toHaveBeenCalledWith(new Set(['brain']));
  });

  it('lets a caller word the remove button', () => {
    render(
      <TagGroup label="Services" onRemove={() => {}}>
        <TagList>
          <Tag id="brain" removeLabel="Drop">brain</Tag>
        </TagList>
      </TagGroup>,
    );
    expect(screen.getByRole('button', { name: 'Drop brain' })).toBeInTheDocument();
  });
});

describe('Tag styles', () => {
  it('gives the remove button a 24px target and a hover state that does not depend on React Aria', () => {
    // Measured in Chrome; this keeps the rules from being dropped. FileList and
    // FilterBar put the same class on native buttons, which never get `data-hovered`.
    const css = readFileSync(resolve(process.cwd(), 'src/styles/controls.css'), 'utf8');
    const base = css.match(/\.dhk-tag__remove\s*\{([^}]*)\}/)![1];
    expect(base).toMatch(/padding:\s*calc\(\(1\.5rem - 1em\) \/ 2\)/);
    expect(css).toMatch(/\.dhk-tag__remove:hover\s*[,{]/);
  });
});

