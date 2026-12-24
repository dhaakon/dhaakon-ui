import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { color, theme } from '../src/tokens';

function rgb(value: string, background: number[] = [255, 255, 255]): number[] {
  if (value.startsWith('#')) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
  const values = value.match(/[\d.]+/g)!.map(Number);
  const alpha = values[3] ?? 1;
  return values.slice(0, 3).map((channel, i) => channel * alpha + background[i] * (1 - alpha));
}
function luminance(channels: number[]) {
  const [r, g, b] = channels.map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function contrast(foreground: string, background: string) {
  const bg = rgb(background);
  const values = [luminance(rgb(foreground, bg)), luminance(bg)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe('semantic tokens', () => {
  for (const [name, palette] of Object.entries(theme)) {
    for (const surface of ['bg', 'surface', 'surfaceRaised'] as const) {
      for (const foreground of ['text', 'textMuted', 'textSubtle', 'accentText', 'info', 'success', 'warning', 'danger'] as const) {
        it(`${name} ${foreground} on ${surface} meets 4.5:1`, () => {
          expect(contrast(palette[foreground], palette[surface])).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
    it(`${name} action text remains readable on brand orange and hover`, () => {
      expect(contrast(palette.textOnAccent, color.orange)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette.textOnAccent, name === 'light' ? color.orangeDeep : '#ff7a48')).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('ships every theme data value in the CSS source of truth', () => {
    const css = readFileSync('src/styles/dhaakon-ui.css', 'utf8').toLowerCase();
    for (const palette of Object.values(theme)) for (const value of Object.values(palette)) expect(css).toContain(value.toLowerCase());
  });
});

// ---- the data mirror and the stylesheet are the same tokens ------------------

const stylesheet = readFileSync('src/styles/dhaakon-ui.css', 'utf8');
/** The custom properties declared in the first rule that starts with `selector`. */
function declarations(selector: string, from = 0): Record<string, string> {
  const start = stylesheet.indexOf(selector, from);
  if (start === -1) throw new Error(`no rule for ${selector}`);
  const open = stylesheet.indexOf('{', start);
  const close = stylesheet.indexOf('}', open);
  const entries = [...stylesheet.slice(open + 1, close).matchAll(/(--dhk-[\w-]+)\s*:\s*([^;]+);/g)];
  return Object.fromEntries(entries.map(([, name, value]) => [name, value.trim().replace(/\s+/g, ' ')]));
}
const rootTokens = declarations(':root {');
const darkTokens = declarations(":root[data-theme='dark']");
const osDarkTokens = declarations(":root:not([data-theme='light']):not(.dhk-light)");
const lightScopeTokens = declarations('.dhk-light {');
const compactTokens = declarations("[data-density='compact']");

/** Follow `var(--dhk-x)` references, looking in `scope` first and then in `:root`. */
function resolve(value: string, scope: Record<string, string> = {}): string {
  return value.replace(/var\((--dhk-[\w-]+)\)/g, (_, name: string) => resolve(scope[name] ?? rootTokens[name], scope));
}
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/(\D)(\d)/g, '$1-$2');
const same = (a: string | number, b: string) => expect(String(a).toLowerCase()).toBe(b.toLowerCase());

describe('tokens.ts mirrors the stylesheet', () => {
  it('raw palette and semantic colour aliases', () => {
    for (const [name, value] of Object.entries(color)) same(value, resolve(rootTokens[`--dhk-${kebab(name)}`]));
  });

  it('type, space, shape, motion, layout and elevation', async () => {
    const tokens = await import('../src/tokens');
    const groups: Array<[Record<string, string | number>, (key: string) => string]> = [
      [tokens.font, (key) => `--dhk-font-${key}`],
      [tokens.weight, (key) => `--dhk-weight-${key}`],
      [tokens.fontSize, (key) => `--dhk-text-${key}`],
      [tokens.tracking, (key) => `--dhk-tracking-${kebab(key)}`],
      [tokens.leading, (key) => `--dhk-leading-${key}`],
      [tokens.space, (key) => `--dhk-space-${key}`],
      [tokens.radius, (key) => (key === 'none' ? '--dhk-radius' : `--dhk-radius-${key}`)],
      [tokens.motion, (key) => (key === 'ease' ? '--dhk-ease' : `--dhk-${kebab(key)}`)],
      [tokens.layout, (key) => `--dhk-${kebab(key)}`],
      [tokens.elevation, (key) => `--dhk-z-${key}`],
      [tokens.density.comfortable, (key) => `--dhk-control-height-${key}`],
    ];
    for (const [group, property] of groups) {
      for (const [key, value] of Object.entries(group)) {
        expect(rootTokens[property(key)], property(key)).toBeDefined();
        same(value, rootTokens[property(key)]);
      }
    }
    for (const [key, value] of Object.entries(tokens.density.compact)) same(value, compactTokens[`--dhk-control-height-${key}`]);
  });

  it('both themes, value for value', () => {
    for (const [key, value] of Object.entries(theme.light)) same(value, resolve(rootTokens[`--dhk-${kebab(key)}`]));
    for (const [key, value] of Object.entries(theme.dark)) {
      const property = `--dhk-${kebab(key)}`;
      same(value, resolve(darkTokens[property] ?? rootTokens[property], darkTokens));
    }
  });

  it('the three places a theme is declared agree with each other', () => {
    // Dark by attribute or class, and dark by OS preference.
    for (const [property, value] of Object.entries(osDarkTokens)) expect(darkTokens[property], property).toBe(value);
    for (const property of Object.keys(darkTokens)) {
      // The accent is the same orange in both themes, so the OS block does not repeat it.
      if (property !== '--dhk-accent') expect(osDarkTokens[property], `${property} is missing from the OS-preference block`).toBeDefined();
    }
    // An explicit light scope restores exactly what the dark blocks changed.
    for (const property of Object.keys(darkTokens)) {
      expect(lightScopeTokens[property], `${property} is not reset by .dhk-light`).toBeDefined();
      expect(resolve(lightScopeTokens[property])).toBe(resolve(rootTokens[property]));
    }
  });

  it('the optional Tailwind theme carries the same values', () => {
    const tailwind = readFileSync('src/styles/theme.css', 'utf8');
    const read = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(tailwind)?.[1].trim().replace(/\s+/g, ' ');
    const pairs: Array<[string, string]> = [
      ['--color-paper', '--dhk-paper'], ['--color-paper-bright', '--dhk-paper-bright'], ['--color-ink', '--dhk-ink'],
      ['--color-ink-soft', '--dhk-ink-soft'], ['--color-accent', '--dhk-orange'], ['--color-accent-deep', '--dhk-orange-deep'],
      ['--color-blue', '--dhk-blue'], ['--color-blue-deep', '--dhk-blue-deep'], ['--color-violet', '--dhk-violet'],
      ['--color-acid', '--dhk-acid'], ['--font-serif', '--dhk-font-serif'], ['--font-mono', '--dhk-font-mono'],
      ['--font-sans', '--dhk-font-sans'], ['--font-condensed', '--dhk-font-condensed'],
      ['--text-display', '--dhk-text-display'], ['--text-title', '--dhk-text-title'],
      ['--tracking-display', '--dhk-tracking-display'], ['--tracking-label', '--dhk-tracking-label'],
      ['--tracking-label-wide', '--dhk-tracking-label-wide'], ['--ease-dhk', '--dhk-ease'],
      ['--radius-none', '--dhk-radius'], ['--spacing-gutter', '--dhk-gutter'], ['--spacing-header', '--dhk-header-height'],
    ];
    for (const [utility, token] of pairs) expect(read(utility), utility).toBe(rootTokens[token]);
  });
});
