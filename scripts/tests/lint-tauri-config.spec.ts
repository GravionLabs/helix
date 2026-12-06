import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HX_WINDOW_MIN_HEIGHT, HX_WINDOW_MIN_WIDTH } from '../../projects/app/src/lib/window';
// @ts-expect-error plain .mjs without types
import { run } from '../../projects/lint/bin/helix-lint.mjs';
// @ts-expect-error plain .mjs without types
import {
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  TAURI_RULES,
  checkTauriConfig,
  mergeTauriConfig,
} from '../../projects/lint/tauri.mjs';

const ROOT = resolve(__dirname, '../..');
const BIN = join(ROOT, 'projects/lint/bin/helix-lint.mjs');
const FIXTURES = join(__dirname, 'fixtures/lint-tauri');

interface Finding {
  rule: string;
  key: string;
  message: string;
}

const base = (): any => ({
  app: {
    security: {
      csp: { 'default-src': "'self'" },
      devCsp: { 'default-src': "'self'" },
      dangerousDisableAssetCspModification: ['style-src'],
    },
    windows: [{ label: 'main', minWidth: 720, minHeight: 480 }],
  },
});

const only = (config: unknown): Pick<Finding, 'rule' | 'key'>[] =>
  (checkTauriConfig(config) as Finding[]).map(({ rule, key }) => ({
    rule,
    key,
  }));

describe('checkTauriConfig', () => {
  it('reports nothing for a complete config', () => {
    expect(checkTauriConfig(base())).toEqual([]);
    const asString = base();
    asString.app.security.csp = "default-src 'self'";
    expect(checkTauriConfig(asString)).toEqual([]);
  });

  it.each([
    ['csp null', (c: any) => (c.app.security.csp = null), 'tauri/csp', 'app.security.csp'],
    ['devCsp null', (c: any) => (c.app.security.devCsp = null), 'tauri/csp', 'app.security.devCsp'],
    [
      'devCsp missing',
      (c: any) => delete c.app.security.devCsp,
      'tauri/csp',
      'app.security.devCsp',
    ],
    [
      'style-src missing',
      (c: any) => delete c.app.security.dangerousDisableAssetCspModification,
      'tauri/style-src',
      'app.security.dangerousDisableAssetCspModification',
    ],
    [
      'style-src true',
      (c: any) => (c.app.security.dangerousDisableAssetCspModification = true),
      'tauri/style-src',
      'app.security.dangerousDisableAssetCspModification',
    ],
    [
      'style-src list without it',
      (c: any) => (c.app.security.dangerousDisableAssetCspModification = ['script-src']),
      'tauri/style-src',
      'app.security.dangerousDisableAssetCspModification',
    ],
    [
      'minWidth 600',
      (c: any) => (c.app.windows[0].minWidth = 600),
      'tauri/window-min-size',
      'app.windows[0].minWidth',
    ],
    [
      'minHeight missing',
      (c: any) => delete c.app.windows[0].minHeight,
      'tauri/window-min-size',
      'app.windows[0].minHeight',
    ],
    ['no windows', (c: any) => (c.app.windows = []), 'tauri/window-min-size', 'app.windows'],
  ])('%s gives one finding', (_name, mutate, rule, key) => {
    const config = base();
    mutate(config);
    expect(only(config)).toEqual([{ rule, key }]);
  });

  it('names the value found and the minimum', () => {
    const config = base();
    config.app.windows[0].minWidth = 600;
    expect((checkTauriConfig(config) as Finding[])[0].message).toMatch(/600.*720/);
  });

  it('treats a window without a label as the main window; with several only "main" counts', () => {
    const unlabeled = base();
    delete unlabeled.app.windows[0].label;
    unlabeled.app.windows[0].minWidth = 100;
    expect(only(unlabeled)).toEqual([
      { rule: 'tauri/window-min-size', key: 'app.windows[0].minWidth' },
    ]);

    const several = base();
    several.app.windows = [{ label: 'about', minWidth: 10 }, ...several.app.windows];
    expect(checkTauriConfig(several)).toEqual([]);
    several.app.windows[1].minHeight = 100;
    expect(only(several)).toEqual([
      { rule: 'tauri/window-min-size', key: 'app.windows[1].minHeight' },
    ]);
  });

  it('reports a config without any app section', () => {
    expect(new Set(only({}).map((f) => f.rule))).toEqual(new Set(TAURI_RULES));
  });

  it('uses the minimum sizes of @gravionlabs/helix-app', () => {
    expect(MIN_WINDOW_WIDTH).toBe(HX_WINDOW_MIN_WIDTH);
    expect(MIN_WINDOW_HEIGHT).toBe(HX_WINDOW_MIN_HEIGHT);
  });
});

describe('checkTauriConfig allow', () => {
  const small = () => {
    const c = base();
    c.app.windows[0].minWidth = 480;
    return c;
  };
  const allow = [{ rule: 'tauri/window-min-size', reason: 'Popup' }];

  it('turns off the named rule only', () => {
    expect(checkTauriConfig(small(), { allow })).toEqual([]);
    const c = small();
    c.app.security.csp = null;
    expect((checkTauriConfig(c, { allow }) as Finding[]).map((f) => f.rule)).toEqual(['tauri/csp']);
  });

  it('turns off two rules', () => {
    const c = small();
    c.app.security.csp = null;
    const both = [...allow, { rule: 'tauri/csp', reason: 'x' }];
    expect(checkTauriConfig(c, { allow: both })).toEqual([]);
  });

  it('throws for a missing reason, an empty reason and an unknown rule', () => {
    for (const entry of [
      { rule: 'tauri/window-min-size' },
      { rule: 'tauri/window-min-size', reason: '' },
      { rule: 'tauri/unknown', reason: 'x' },
    ]) {
      expect(() => checkTauriConfig(base(), { allow: [entry] })).toThrow(/tauri allow/);
    }
  });
});

describe('mergeTauriConfig', () => {
  it('merges objects, replaces arrays and scalars, removes null keys, in argument order', () => {
    expect(
      mergeTauriConfig(
        { a: { b: 1, c: [1, 2] }, d: 1, e: 1 },
        { a: { c: [3] }, d: null },
        { a: { b: 2 }, e: 5 },
      ),
    ).toEqual({ a: { b: 2, c: [3] }, e: 5 });
  });

  it('does not change its inputs', () => {
    const b = base();
    mergeTauriConfig(b, { app: { security: { csp: null } } });
    expect(b.app.security.csp).toBeDefined();
  });

  it('replaces app.windows as a whole', () => {
    const merged = mergeTauriConfig(base(), {
      app: { windows: [{ label: 'main' }] },
    }) as any;
    expect(merged.app.windows).toEqual([{ label: 'main' }]);
  });
});

describe('helix-lint tauri', () => {
  const cli = (...args: string[]) =>
    spawnSync(process.execPath, [BIN, ...args], {
      cwd: ROOT,
      encoding: 'utf8',
    });

  it('exits 0 for the passing fixture', () => {
    const result = cli('tauri', join(FIXTURES, 'pass.json'));
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
  });

  it('exits 1 with one stderr line per finding', () => {
    const result = cli('tauri', join(FIXTURES, 'fail.json'));
    expect(result.status).toBe(1);
    const lines = result.stderr.trim().split('\n');
    expect(lines).toHaveLength(5);
    expect(lines[0]).toContain('fail.json');
    expect(lines[0]).toContain('tauri/csp');
    expect(lines[0]).toContain('app.security.csp');
  });

  it('exits 2 for a missing file, invalid JSON and an unknown subcommand', () => {
    expect(cli('tauri', join(FIXTURES, 'nope.json')).status).toBe(2);
    expect(cli('tauri', join(FIXTURES, 'invalid.json')).status).toBe(2);
    expect(cli('frobnicate').status).toBe(2);
  });

  it('reads src-tauri/tauri.conf.json without a file argument', () => {
    const lines: string[] = [];
    expect(run(['tauri'], { err: (l: string) => lines.push(l) })).toBe(2);
    expect(lines[0]).toContain('src-tauri/tauri.conf.json');
  });

  const fx = (name: string) => join(FIXTURES, name);

  it('names the variant that removes the CSP', () => {
    const result = cli('tauri', fx('pass.json'), fx('variant-no-csp.json'));
    expect(result.status).toBe(1);
    const lines = result.stderr.trim().split('\n');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('variant-no-csp.json');
    expect(lines[0]).toContain('tauri/csp');
    expect(lines[0]).toContain('app.security.csp');
  });

  it('lets a variant set a devCsp the base has as null', () => {
    expect(cli('tauri', fx('pass.json'), fx('variant-no-csp.json')).status).toBe(1);
    const result = cli('tauri', fx('base-no-dev-csp.json'), fx('variant-dev-csp.json'));
    expect(result.stderr).not.toContain('app.security.devCsp');
  });

  it('replaces the windows of the base and names the variant', () => {
    const result = cli('tauri', fx('pass.json'), fx('variant-windows.json'));
    expect(result.status).toBe(1);
    const lines = result.stderr.trim().split('\n');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('variant-windows.json');
    expect(lines[0]).toContain('app.windows[0].minWidth');
  });

  it('applies the variants in argument order', () => {
    expect(
      cli('tauri', fx('pass.json'), fx('variant-no-csp.json'), fx('variant-windows.json')).stderr,
    ).toContain('app.security.csp');
    const lines: string[] = [];
    const code = run(['tauri', fx('pass.json'), fx('variant-windows.json'), fx('pass.json')], {
      err: (l: string) => lines.push(l),
    });
    expect(code).toBe(0);
    expect(lines).toEqual([]);
  });

  it('keeps a finding of the base on the base file', () => {
    const result = cli('tauri', fx('fail.json'), fx('variant-bundle.json'));
    expect(result.stderr.trim().split('\n')[0]).toContain('fail.json');
  });

  it('a variant of bundle or productName changes no finding', () => {
    expect(cli('tauri', fx('pass.json'), fx('variant-bundle.json')).status).toBe(0);
  });

  it('exits 2 for a missing or invalid variant and names it', () => {
    for (const name of ['nope.json', 'invalid.json']) {
      const result = cli('tauri', fx('pass.json'), fx(name));
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(name);
    }
  });

  describe('--allow', () => {
    const small = join(FIXTURES, 'allow-small.json');
    const allowArg = 'tauri/window-min-size=Popup window, smaller than the shell';

    it('turns off the rule and prints rule and reason on stdout', () => {
      const result = cli('tauri', '--allow', allowArg, small);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('tauri/window-min-size');
      expect(result.stdout).toContain('Popup window, smaller than the shell');
    });

    it('keeps the other rules running', () => {
      const result = cli(
        'tauri',
        '--allow',
        allowArg,
        small,
        join(FIXTURES, 'variant-no-csp.json'),
      );
      expect(result.status).toBe(1);
      const lines = result.stderr.trim().split('\n');
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain('tauri/csp');
    });

    it('turns off two rules with two flags', () => {
      const result = cli(
        'tauri',
        '--allow',
        allowArg,
        '--allow',
        'tauri/csp=x',
        small,
        join(FIXTURES, 'variant-no-csp.json'),
      );
      expect(result.status).toBe(0);
    });

    it('exits 2 naming the entry for a bad entry', () => {
      for (const bad of ['tauri/window-min-size', 'tauri/window-min-size=', 'tauri/unknown=x']) {
        const result = cli('tauri', '--allow', bad, small);
        expect(result.status).toBe(2);
        expect(result.stderr).toContain(bad.split('=')[0]);
      }
    });
  });
});

describe('the Tauri settings of docs/HELIX-APP.md', () => {
  const doc = readFileSync(join(ROOT, 'docs/HELIX-APP.md'), 'utf8');

  // The JSON block (a fragment of an object) under a "## heading" of the doc.
  const jsonBlock = (heading: string): string => {
    const start = doc.indexOf(`\n## ${heading}\n`);
    if (start < 0) throw new Error(`no section "${heading}"`);
    const rest = doc.slice(start + heading.length + 5);
    const next = rest.search(/\n## /);
    const section = next < 0 ? rest : rest.slice(0, next);
    const match = /```json\n([\s\S]*?)\n```/.exec(section);
    if (!match) throw new Error(`no json block in "${heading}"`);
    return match[1];
  };

  it('builds one config from the CSP and window size blocks that passes the check', () => {
    const security = JSON.parse(`{${jsonBlock('Tauri content security policy')}}`).security;
    const app = JSON.parse(`{${jsonBlock('Window size')}}`).app;
    expect(checkTauriConfig({ app: { ...app, security } })).toEqual([]);
  });

  it('fails when the CSP block is removed', () => {
    const app = JSON.parse(`{${jsonBlock('Window size')}}`).app;
    expect(new Set(only({ app }).map((f) => f.rule))).toEqual(
      new Set(['tauri/csp', 'tauri/style-src']),
    );
  });

  it('fails when the window size block is removed', () => {
    const security = JSON.parse(`{${jsonBlock('Tauri content security policy')}}`).security;
    expect(only({ app: { security } })).toEqual([
      { rule: 'tauri/window-min-size', key: 'app.windows' },
    ]);
  });
});
