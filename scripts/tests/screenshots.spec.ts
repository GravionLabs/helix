import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from '../screenshots.mjs';
import { THEMES, VIEWS } from '../screenshots/views.mjs';

const ROOT = join(import.meta.dirname, '../..');
const NAMES = ['inset-shell', 'dashboard', 'form', 'data-table', 'settings-view'];

describe('pnpm screenshots', () => {
  it('shoots every view into docs/public/screenshots without arguments', () => {
    const { views, out } = parseArgs([]);
    expect(views.map((v) => v.name)).toEqual(NAMES);
    expect(out).toBe('docs/public/screenshots');
  });

  it('takes view names and an output folder in any order', () => {
    const { views, out } = parseArgs(['form', '--out', 'tmp/x', 'dashboard']);
    expect(views.map((v) => v.name)).toEqual(['dashboard', 'form']);
    expect(out).toBe('tmp/x');
  });

  it.each([
    [['nope'], 'unknown view: nope'],
    [['--out'], '--out needs a folder'],
    [['--dark'], 'unknown option: --dark'],
  ])('refuses %j', (args, message) => {
    expect(() => parseArgs(args)).toThrow(message);
  });

  it('has a committed picture of every view in both themes', () => {
    const missing = VIEWS.flatMap((v) => THEMES.map((t) => `${v.name}-${t}.png`)).filter(
      (file) => !existsSync(join(ROOT, 'docs/public/screenshots', file)),
    );
    expect(missing).toEqual([]);
  });

  it('shows a screenshot in the first screen of the README', () => {
    const top = readFileSync(join(ROOT, 'README.md'), 'utf8').split('\n').slice(0, 20).join('\n');
    expect(top).toContain('docs/public/screenshots/inset-shell-light.png');
  });
});
