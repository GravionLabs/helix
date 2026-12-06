import { spawnSync } from 'node:child_process';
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
});
