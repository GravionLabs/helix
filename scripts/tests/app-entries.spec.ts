import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The entries of @gravionlabs/helix-app in its build (#1733): `/workbench`, and `/frame` that forwards to it.
// Needs `pnpm build:lib`; the CI build runs before the tests, so a missing build fails there and is only skipped,
// with a warning, on a developer machine.
const DIST = resolve(__dirname, '../../dist/app');
const built = existsSync(join(DIST, 'fesm2022/gravionlabs-helix-app-workbench.mjs'));
if (!built) {
  const message = 'dist/app is missing or stale: run `pnpm build:lib` before the app-entries tests';
  if (process.env.CI) throw new Error(message);
  process.stderr.write(`Skipped: ${message}\n`);
}

const read = (file: string) => readFileSync(join(DIST, file), 'utf8');
const bundle = (suffix: string) => read(`fesm2022/gravionlabs-helix-app${suffix}.mjs`);

/** The module names an ES bundle imports or exports from. */
const imports = (code: string): string[] =>
  [...code.matchAll(/^(?:import|export)\b[^;'"]*?(?:from\s*)?['"]([^'"]+)['"];/gm)].map(
    (m) => m[1],
  );

describe.skipIf(!built)('the built entries of @gravionlabs/helix-app', () => {
  it('exports /workbench, /frame and both stylesheets', () => {
    const { exports } = JSON.parse(read('package.json'));
    expect(Object.keys(exports)).toEqual(
      expect.arrayContaining(['./workbench', './frame', './workbench.css', './frame.css']),
    );
  });

  it('lets /workbench import the main entry by its package name', () => {
    const found = imports(bundle('-workbench'));
    expect(found).toContain('@gravionlabs/helix-app');
    expect(found.filter((name) => name.startsWith('.'))).toEqual([]);
  });

  it('lets the main entry import nothing of /workbench or /frame', () => {
    const found = imports(bundle(''));
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter((name) => /workbench|frame|^\./.test(name))).toEqual([]);
  });

  it('keeps /frame a mere forward to /workbench, marked as obsolete', () => {
    const code = bundle('-frame')
      .replace(/\/\*[\s\S]*?\*\/|^\/\/.*$/gm, '')
      .trim();
    expect(code.replace(/"/g, "'")).toBe("export * from '@gravionlabs/helix-app/workbench';");
    expect(read('types/gravionlabs-helix-app-frame.d.ts')).toContain('@deprecated');
  });
});
