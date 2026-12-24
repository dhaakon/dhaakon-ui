import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { build } from 'vite';

const run = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporary = await mkdtemp(join(tmpdir(), 'dhaakon-ui-package-'));
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const require = createRequire(import.meta.url);

/** What `react` exports to server components. Everything else is only there on the client. */
async function serverReact() {
  const source = await readFile(join(root, 'node_modules/react/cjs/react.react-server.production.js'), 'utf8');
  return new Set([...source.matchAll(/^exports\.(\w+) =/gm)].map(([, name]) => name));
}

/**
 * Loads an entry the way a server does: every module it reaches, up to the ones
 * marked `'use client'`. None of those may need the browser half of React, or a
 * page that imports `Badge` fails on the server.
 */
async function checkServerGraph(entry, file, available) {
  const queue = [file];
  const seen = new Set(queue);
  let client = 0;
  for (const module of queue) {
    const source = await readFile(module, 'utf8');
    if (/^\s*['"]use client['"]/.test(source)) { client += 1; continue; }
    const where = `${entry} loads ${relative(dirname(file), module)} on the server, which`;
    for (const [, names, from] of source.matchAll(/^(?:import|export)\s+(?:([^;'"]*?)\s+from\s+)?['"]([^'"]+)['"]/gm)) {
      if (from.startsWith('.')) {
        const next = resolve(dirname(module), from);
        if (!seen.has(next)) { seen.add(next); queue.push(next); }
        continue;
      }
      assert(!/^(react-aria|react-stately|react-dom|@internationalized)/.test(from), `${where} imports ${from}; mark it 'use client'`);
      if (from !== 'react') continue;
      for (const name of (names?.match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map((part) => part.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
        assert(available.has(name), `${where} imports ${name} from react; mark it 'use client'`);
      }
    }
    assert(!/\bon[A-Z]\w*: (?:\(|\w+ =>|function|async)/.test(source), `${where} creates an event handler; mark it 'use client'`);
  }
  return { client, server: seen.size - client };
}

/** The modules an app is left with when it bundles one export of the kit, React aside. */
async function bundledWith(name, extracted) {
  await mkdir(join(temporary, 'node_modules/@dhaakon'), { recursive: true });
  await symlink(extracted, join(temporary, 'node_modules/@dhaakon/ui'), 'dir');
  const entry = join(temporary, 'app.js');
  await writeFile(entry, `export { ${name} } from '@dhaakon/ui';\n`);
  const [{ output }] = await build({
    root: temporary,
    configFile: false,
    logLevel: 'silent',
    build: { write: false, lib: { entry, formats: ['es'] }, rollupOptions: { external: /^react(-dom)?($|\/)/ } },
  });
  return output.flatMap((chunk) => Object.entries(chunk.modules ?? {})).filter(([, module]) => module.renderedLength > 0).map(([id]) => id);
}

try {
  // These versions share internal context instances. Update them together.
  assert.equal(pkg.dependencies['react-aria'], require('react-aria-components/package.json').dependencies['react-aria']);
  const { stdout } = await run('npm', ['pack', '--json', '--pack-destination', temporary], { cwd: root });
  const [packed] = JSON.parse(stdout);
  assert.equal(packed.version, pkg.version);
  assert(packed.files.length > 20, 'package should include declarations, split modules, CSS and fonts');
  for (const { path } of packed.files) {
    assert(!/(^|\/)(node_modules|src|docs|tests|storybook-static)\/|\.test\.|\.stories\.|\.npmrc$|\.map$/.test(path), `unexpected package file: ${path}`);
  }
  await run('tar', ['-xzf', join(temporary, packed.filename), '-C', temporary]);
  const extracted = join(temporary, 'package');
  await symlink(join(root, 'node_modules'), join(extracted, 'node_modules'), 'dir');
  const dist = join(extracted, 'dist');
  assert((await readFile(join(dist, 'fonts/OFL.txt'), 'utf8')).includes('Copyright © 2017 IBM Corp.'));
  for (const file of (await readdir(dist)).filter((name) => name.endsWith('.css'))) {
    const css = await readFile(join(dist, file), 'utf8');
    for (const match of css.matchAll(/(?:@import\s+['"]|url\(['"]?)(\.\/[^'"\s)]+)/g)) {
      await readFile(resolve(dist, match[1]));
    }
  }
  const modules = {};
  const available = await serverReact();
  assert(available.has('forwardRef') && !available.has('useState'));
  let clientModules = 0;
  for (const [entry, target] of Object.entries(pkg.exports)) {
    if (typeof target !== 'object') continue;
    await readFile(join(extracted, target.types));
    assert(target.default && !target.import && !target.require, `${entry}: one ESM build under the "default" condition`);
    await readFile(join(extracted, target.default));
    if (!target.default.endsWith('.js')) continue;
    modules[entry] = await import(pathToFileURL(join(extracted, target.default)).href);
    clientModules += (await checkServerGraph(entry, join(extracted, target.default), available)).client;
  }
  assert(clientModules > 40, `only ${clientModules} modules are marked 'use client'; did the build drop the directive?`);
  const badge = await bundledWith('Badge', extracted);
  const extra = badge.filter((id) => /\/(react-aria|react-aria-components|react-stately|@internationalized|@react-\w+)\//.test(id));
  assert(badge.some((id) => id.includes('Badge')) && !extra.length, `an app that only uses Badge also gets ${extra.length} modules of React Aria`);
  const core = modules['.'];
  const app = modules['./app'];
  const site = modules['./site'];
  for (const name of ['Button', 'DhaakonProvider', 'Field', 'Input', 'Select', 'MultiSelect', 'Drawer', 'Modal', 'Tabs']) assert(core[name], `missing core export: ${name}`);
  for (const name of ['TelemetryChart', 'CodeSnippet', 'LogViewer', 'TreeView', 'CommandMenu', 'DataView']) assert(app[name], `missing app export: ${name}`);
  for (const name of ['DisplayHeading', 'FieldNote', 'SectionIntro', 'SiteFooter']) assert(site[name], `missing site export: ${name}`);
  assert(modules['./tokens'].theme.dark.accentText);
  const html = renderToString(h(core.DhaakonProvider, { theme: 'dark', locale: 'en-US' },
    h(core.Button, null, 'Run research'),
    h(core.Field, { label: 'Experiment', id: 'experiment' }, h(core.Input, { defaultValue: 'EXP-041' })),
    h(app.TelemetryChart, { title: 'Signal', labels: ['A', 'B'], series: [{ id: 's', label: 'Sample', values: [1, 2] }] }),
    h(app.CodeSnippet, { code: '{"fixture":true}' }),
    h(app.LogViewer, { entries: [] }),
  ));
  assert(html.includes('Run research') && html.includes('EXP-041') && html.includes('Signal'));
  assert(!html.includes('undefinedpx') && !html.includes('NaN'));
  console.log(`Packed @dhaakon/ui@${pkg.version}: ${packed.files.length} files, ${Object.keys(modules).length} ESM/declaration entry points, CSS/font assets, server component boundaries, tree shaking and SSR smoke passed.`);
} finally {
  // Only the mkdtemp directory owned by this check is removed.
  await rm(temporary, { recursive: true, force: true });
}
