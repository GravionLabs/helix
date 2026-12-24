import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const tailwind = join(ROOT, 'node_modules/.bin/tailwindcss');

const build = (input: string, out: string) =>
  execFileSync(tailwind, ['-i', join(ROOT, input), '-o', out], { cwd: ROOT, stdio: 'pipe' });

/** Every style rule with the at-rules around it, without comments. */
const rules = (css: string): string[] => {
  const found: string[] = [];
  const heads: string[] = [];
  let buf = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      // what stands before the last `;` are statements or declarations before a nested rule, not the selector
      const statements = buf.split(';');
      heads.push((statements.pop() ?? '').trim().replace(/\s+/g, ' '));
      const before = statements.join(';').trim().replace(/\s+/g, ' ');
      if (before && heads.length > 1) found.push(`${heads.slice(0, -1).join(' | ')} { ${before} }`);
      buf = '';
    } else if (ch === '}') {
      const body = buf.trim().replace(/\s+/g, ' ');
      if (body) found.push(`${heads.join(' | ')} { ${body} }`);
      heads.pop();
      buf = '';
    } else buf += ch;
  }
  return found;
};

// top-level rules only: strips @layer blocks' contents by tracking brace depth
const unlayeredSelectors = (css: string): string[] => {
  const found: string[] = [];
  let depth = 0;
  let buf = '';
  const layerDepths: number[] = [];
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      const head = buf.trim();
      if (head.startsWith('@layer')) layerDepths.push(depth);
      else if (layerDepths.length === 0 && !head.startsWith('@')) found.push(head);
      depth++;
      buf = '';
    } else if (ch === '}') {
      depth--;
      if (layerDepths.at(-1) === depth) layerDepths.pop();
      buf = '';
    } else if (ch === ';') buf = '';
    else buf += ch;
  }
  return found;
};

describe('shell stylesheet build', () => {
  let dir = '';
  const pkgDirs: string[] = [];
  const makePkgDir = (): string => {
    const pkgDir = mkdtempSync(join(tmpdir(), 'shell-pkg-'));
    pkgDirs.push(pkgDir);
    return pkgDir;
  };
  let stylesCss = '';
  let globalsCss = '';
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'shell-css-'));
    build('projects/shell/styles-src.css', join(dir, 'styles.css'));
    build('projects/app/styles/styles.css', join(dir, 'app.css'));
    build('projects/app/styles/web.css', join(dir, 'web.css'));
    build('projects/app/styles/web-globals.css', join(dir, 'web-globals.css'));
    build('projects/shell/globals-src.css', join(dir, 'globals.css'));
    stylesCss = readFileSync(join(dir, 'styles.css'), 'utf8');
    globalsCss = readFileSync(join(dir, 'globals.css'), 'utf8');
  }, 120_000);
  afterEach(() => {
    for (const pkgDir of pkgDirs.splice(0)) rmSync(pkgDir, { recursive: true, force: true });
  });
  afterAll(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });
  const pageSelector = (s: string) =>
    /(^|[\s,])(html|body)\s*$/.test(s) || /^(html|body)\b/.test(s);

  it.each([
    ['styles.css', 'web.css'],
    ['styles.css', 'app.css'],
    ['globals.css', 'web-globals.css'],
  ])('holds in %s every rule of %s', (shell, successor) => {
    const own = new Set(rules(readFileSync(join(dir, shell), 'utf8')));
    const theirs = rules(readFileSync(join(dir, successor), 'utf8'));
    expect(theirs.length).toBeGreaterThan(0);
    // the theme block of Tailwind lists the variables in use, so it is a superset rather than the same rule
    expect(theirs.filter((rule) => !rule.startsWith('@layer theme') && !own.has(rule))).toEqual([]);
  });

  it('has no unlayered html or body rule in styles.css', () => {
    // the one exception is the font chosen in the settings, which applies only while it is set (app styles.css)
    const selectors = unlayeredSelectors(stylesCss).filter(pageSelector);
    expect(selectors).toEqual(['html[style*="--hx-font-family"] body']);
  });

  it('keeps the app-dark surface overrides in styles.css', () => {
    expect(stylesCss).toMatch(/:root\[class\*=["']?app-dark["']?\]/);
  });

  it('keeps the data-theme dark surface overrides and a dark: utility for the attribute', () => {
    expect(stylesCss).toMatch(/:root\[data-theme=["']?dark["']?\]/);
    expect(stylesCss).toMatch(/\.dark\\:[^{]*\[data-theme="dark"\][^{]*\{/);
  });

  it.each([
    ['--helix-font-sans', 'var(--h-font-family-sans)'],
    ['--helix-font-display', 'var(--helix-font-sans)'],
    ['--helix-font-mono', 'var(--h-font-family-mono)'],
  ])('keeps %s as an alias of the font family token', (name, value) => {
    const values = [...stylesCss.matchAll(new RegExp(`${name}:\\s*([^;}]+)`, 'g'))].map(
      (m) => m[1],
    );
    expect(values).toEqual([value]);
  });

  it('carries the page rules in the opt-in globals.css', () => {
    expect(unlayeredSelectors(globalsCss)).toEqual(expect.arrayContaining(['html', 'body']));
    expect(globalsCss).toMatch(/font-size:\s*14px/);
  });

  it('exports globals.css next to styles.css from the package', () => {
    const pkgDir = makePkgDir();
    writeFileSync(join(pkgDir, 'package.json'), '{"name":"x"}');
    writeFileSync(join(pkgDir, 'styles.css'), '');
    writeFileSync(join(pkgDir, 'globals.css'), '');
    execFileSync('node', [join(ROOT, 'scripts/add-css-export.mjs'), pkgDir, 'globals.css'], {
      stdio: 'pipe',
    });
    const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
    expect(pkg.exports).toEqual({
      './styles.css': './styles.css',
      './globals.css': './globals.css',
    });
    expect(existsSync(join(pkgDir, 'globals.css'))).toBe(true);
  });

  it('fails on a listed extra file that is missing and leaves package.json untouched', () => {
    const pkgDir = makePkgDir();
    const original = '{"name":"x"}';
    writeFileSync(join(pkgDir, 'package.json'), original);
    writeFileSync(join(pkgDir, 'styles.css'), '');
    let status: number | null = 0;
    let stderr = '';
    try {
      execFileSync('node', [join(ROOT, 'scripts/add-css-export.mjs'), pkgDir, 'globals.css'], {
        stdio: 'pipe',
      });
    } catch (e) {
      const err = e as { status: number | null; stderr: Buffer };
      status = err.status;
      stderr = err.stderr.toString();
    }
    expect(status).not.toBe(0);
    expect(stderr).toContain('globals.css does not exist');
    expect(readFileSync(join(pkgDir, 'package.json'), 'utf8')).toBe(original);
  });

  it('wires globals.css into build:lib:css', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['build:lib:css']).toMatch(/add-css-export\.mjs dist\/shell globals\.css/);
  });
});
