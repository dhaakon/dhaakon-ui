// @vitest-environment node
/// <reference types="vite/client" />
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadCsf } from 'storybook/internal/csf-tools';
import { expect, it } from 'vitest';
import { COMPONENTS, storybookLink } from '../docs/src/lib/registry';

/** Every path Storybook answers for, worked out from the story files by its own parser. */
function storybookPaths(): Set<string> {
  const src = resolve(import.meta.dirname, '../src');
  const paths = new Set<string>();
  for (const file of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.stories.tsx')) continue;
    const { meta, stories } = loadCsf(readFileSync(join(src, file), 'utf8'), {
      fileName: file,
      makeTitle: (title) => title!,
    }).parse();
    for (const { id } of stories) {
      paths.add(`/story/${id}`);
      if (meta.tags?.includes('autodocs')) paths.add(`/docs/${id.split('--')[0]}--docs`);
    }
  }
  return paths;
}

it('links every documented component to an entry Storybook has', () => {
  const paths = storybookPaths();
  const linked = COMPONENTS.filter((doc) => doc.storybook);
  expect(linked.length).toBeGreaterThan(50);

  const dead = linked.filter((doc) => {
    const id = storybookLink(doc)!.split('?path=')[1];
    return !paths.has(id) || !paths.has(`/story/${doc.storybook}`);
  });
  expect(dead.map((doc) => `${doc.slug} -> ${storybookLink(doc)}`)).toEqual([]);
});
