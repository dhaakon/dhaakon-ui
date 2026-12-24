import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

const pkg = createRequire(import.meta.url)('./package.json');
const EXTERNAL = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
  'react/jsx-runtime',
];

const src = resolve(__dirname, 'src');
const isClientModule = (id: string) => id.startsWith(src) && /^\s*['"]use client['"]/.test(readFileSync(id, 'utf8'));

// Library build. Storybook has its own Vite pipeline and ignores this file.
export default defineConfig({
  plugins: [
    react(),
    dts({ include: ['src'], exclude: ['src/**/*.stories.*', 'src/**/*.test.*', 'src/stories/**'], rollupTypes: true }),
  ],
  resolve: {
    alias: { '@': src },
  },
  build: {
    lib: {
      entry: {
        index: resolve(src, 'index.ts'),
        tokens: resolve(src, 'tokens.ts'),
        site: resolve(src, 'site/index.ts'),
        app: resolve(src, 'app/index.ts'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      // Everything in dependencies/peerDependencies stays external so consumers
      // dedupe one copy — bundling React Aria here would double it in any app
      // that also uses it directly.
      external: (id) => EXTERNAL.some((p) => id === p || id.startsWith(`${p}/`)),
      output: {
        // One file per module, so an app that imports `Badge` loads `Badge`.
        // As one bundle, `clsx` and React Aria calls at its top level kept a
        // bundler from dropping the other ninety components.
        preserveModules: true,
        preserveModulesRoot: src,
        // Rollup drops module directives. A module that is client code in the
        // source has to say so in the package, or a server component that
        // imports anything from the kit runs all of it on the server.
        banner: (chunk) => (chunk.moduleIds.some(isClientModule) ? "'use client';" : ''),
      },
    },
    // Maps are not published, and their sources are not in the package.
    sourcemap: false,
    minify: false,
    emptyOutDir: true,
  },
});
