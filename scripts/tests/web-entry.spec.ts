import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build, type Plugin } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The entry `/web` of @gravionlabs/helix-app (#1737, ADR 0041).
const ROOT = resolve(__dirname, '../..');
const APP = join(ROOT, 'projects/app');

const sources = (dir: string): { file: string; code: string }[] =>
  readdirSync(join(APP, dir), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.(ts|html)$/.test(file) && !file.endsWith('.spec.ts'))
    .map((file) => ({ file: `${dir}/${file}`, code: readFileSync(join(APP, dir, file), 'utf8') }));

/** The module names a source imports or exports from. */
const imports = (code: string): string[] =>
  [...code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);

describe('the sources of /web', () => {
  const offending = (dir: string, forbidden: RegExp) =>
    sources(dir).flatMap(({ file, code }) =>
      imports(code)
        .filter((name) => forbidden.test(name))
        .map((name) => `${file}: ${name}`),
    );

  it('import nothing of /workbench or /frame', () => {
    expect(sources('web').length).toBeGreaterThan(0);
    expect(offending('web', /workbench|frame/)).toEqual([]);
  });

  it.each(['workbench', 'frame', 'src'])('are not imported by %s', (dir) => {
    expect(offending(dir, /helix-app\/web(\/|$)|(^|\/)web(\/|$)/)).toEqual([]);
  });

  it('import nothing of @ngrx', () => {
    expect(offending('web', /^@ngrx\//)).toEqual([]);
  });

  it('draw the same Helix mark as helix-shell', () => {
    const shell = join(ROOT, 'projects/shell/src/lib/layout/components/nav-rail/helix-mark.svg');
    expect(readFileSync(join(APP, 'web/nav-rail/mark.svg'), 'utf8')).toBe(
      readFileSync(shell, 'utf8'),
    );
  });

  // A content security policy that forbids inline styles blocks style attributes and style elements.
  it('add no style attribute and no component style', () => {
    const found = sources('web')
      .filter(({ code }) => /\sstyle="|\[attr\.style\]|\bstyles?:\s*[['"`]|styleUrls?:/.test(code))
      .map(({ file }) => file);
    expect(found).toEqual([]);
  });
});

// Needs `pnpm build:lib`; the CI build runs before the tests, so a missing build fails there and is only skipped,
// with a warning, on a developer machine.
const DIST = join(ROOT, 'dist/app');
const UI = join(ROOT, 'dist/ui');
const built =
  existsSync(join(DIST, 'fesm2022/gravionlabs-helix-app-web.mjs')) &&
  existsSync(join(UI, 'package.json'));
if (!built) {
  const message =
    'dist/app or dist/ui is missing or stale: run `pnpm build:lib` before the web-entry tests';
  if (process.env.CI) throw new Error(message);
  process.stderr.write(`Skipped: ${message}\n`);
}

/** Every bare import is the business of the app's bundler, but the Helix packages and the two the app lacks. */
const externalPeers: Plugin = {
  name: 'external-peers',
  setup(b) {
    b.onResolve({ filter: /^[^./]/ }, (args) =>
      /^(@gravionlabs\/helix-(ui|app)|@ngrx\/signals|primeicons)(\/|$)/.test(args.path)
        ? undefined
        : { path: args.path, external: true },
    );
  },
};

describe.skipIf(!built)('the built entry /web', () => {
  let app = '';
  const nodePath = process.env.NODE_PATH;

  // An app outside the workspace with the Helix packages only: neither @ngrx/signals nor primeicons resolves.
  beforeAll(() => {
    delete process.env.NODE_PATH;
    app = mkdtempSync(join(tmpdir(), 'helix-web-consumer-'));
    for (const [name, dist] of [
      ['helix-app', DIST],
      ['helix-ui', UI],
    ]) {
      const pkg = join(app, 'node_modules/@gravionlabs', name);
      mkdirSync(pkg, { recursive: true });
      cpSync(dist, pkg, { recursive: true });
    }
  });

  afterAll(() => {
    if (app) rmSync(app, { recursive: true, force: true });
    if (nodePath !== undefined) process.env.NODE_PATH = nodePath;
  });

  const bundle = async (source: string) => {
    const entry = join(app, `main-${Math.random().toString(36).slice(2)}.ts`);
    writeFileSync(entry, source);
    const result = await build({
      entryPoints: [entry],
      absWorkingDir: app,
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'browser',
      logLevel: 'silent',
      plugins: [externalPeers],
    });
    return result.outputFiles[0].text;
  };

  it('is exported with its stylesheets', () => {
    const { exports } = JSON.parse(readFileSync(join(DIST, 'package.json'), 'utf8'));
    expect(Object.keys(exports)).toEqual(
      expect.arrayContaining(['./web', './web.css', './web-globals.css']),
    );
    for (const file of ['web.css', 'web-globals.css']) {
      expect(existsSync(join(DIST, file)), file).toBe(true);
    }
  });

  it('is not in the bundle of an app that does not import it', async () => {
    const out = await bundle(
      [
        "import * as main from '@gravionlabs/helix-app';",
        "import * as workbench from '@gravionlabs/helix-app/workbench';",
        "import * as frame from '@gravionlabs/helix-app/frame';",
        'console.log(main, workbench, frame);',
      ].join('\n'),
    );
    expect(out).toContain('hx-app-shell');
    expect(out).not.toMatch(/hx-web-layout|layout-wrapper|HxNavigationState/);
    expect(out).not.toMatch(/(from\s*|import\s*)["'](@ngrx|primeicons)/);
  });

  it('bundles without @ngrx/signals and primeicons itself', async () => {
    const out = await bundle(
      "import { HxWebLayout } from '@gravionlabs/helix-app/web';\nconsole.log(HxWebLayout);\n",
    );
    expect(out).toContain('hx-web-layout');
  });
});

// `/web` needs no icon font (#1738): own icons are inline SVG, only an icon an app passes in is a class.
describe('the icons of /web', () => {
  it('name no class of PrimeIcons in a template or a default', () => {
    const found = sources('web')
      .filter(({ code }) =>
        /['"\s]pi[\s'"]|['"\s]pi-[a-z]/.test(code.replace(/\/\*[\s\S]*?\*\//g, '')),
      )
      .map(({ file }) => file);
    expect(found).toEqual([]);
  });
});

describe('the peers of @gravionlabs/helix-app', () => {
  it('name every Angular package /web imports', () => {
    const { peerDependencies } = JSON.parse(readFileSync(join(APP, 'package.json'), 'utf8'));
    const used = sources('web').flatMap(({ code }) =>
      imports(code)
        .filter((name) => name.startsWith('@angular/'))
        .map((name) => name.split('/').slice(0, 2).join('/')),
    );
    expect(Object.keys(peerDependencies)).toEqual(expect.arrayContaining([...new Set(used)]));
  });
});
