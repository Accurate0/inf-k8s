#!/usr/bin/env node
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { componentize } from 'componentize-qjs';
import { build } from 'esbuild';

const { values } = parseArgs({
  options: {
    entry: { type: 'string', default: 'src/main.ts' },
    out: { type: 'string' },
  },
});

if (!values.out) {
  console.error('usage: ortzi-wasm-build --entry src/main.ts --out dist/name.wasm');
  process.exit(2);
}

const work = await mkdtemp(join(tmpdir(), 'ortzi-wasm-'));
try {
  const bundle = join(work, 'bundle.js');
  await build({
    entryPoints: [resolve(values.entry)],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    mainFields: ['module', 'main'],
    alias: { debug: fileURLToPath(new URL('./stubs/debug.js', import.meta.url)) },
    // QuickJS has no console, TextEncoder, TextDecoder, timers or URL; bundles get the ones they use
    inject: ['./src/globals.js', './src/url.js'].map((file) =>
      fileURLToPath(new URL(file, import.meta.url)),
    ),
    target: 'es2022',
    outfile: bundle,
    external: ['ortzi:*', 'wasi:*'],
    logLevel: 'warning',
  });

  // QuickJS with component-model async: tasks imports return promises, run is awaited
  const { component } = await componentize({
    witPath: fileURLToPath(new URL('./wit', import.meta.url)),
    world: 'guest-async',
    jsSource: await readFile(bundle, 'utf8'),
    jsPath: bundle,
  });

  const out = resolve(values.out);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, component);
  console.error(`built ${out} (${component.byteLength} bytes)`);
} finally {
  await rm(work, { recursive: true, force: true });
}
