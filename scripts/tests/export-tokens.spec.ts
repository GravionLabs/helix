import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { helixTokens } from '../../projects/tokens/src/index.ts';
import { DARK_SELECTOR, exportPreset, loadTokens, PRESETS, tokensOf } from '../export-tokens.mjs';
import { resolveTokens } from '../tokens/resolve.mjs';

describe('tokensOf', () => {
  it('splits custom properties by colour scheme', () => {
    const css = `:root,:host{--h-primary-color:#123;--h-surface-0:#fff}
      ${DARK_SELECTOR}{--h-surface-0:#000}
      .h-button{color:red}`;
    expect(tokensOf(css)).toEqual({
      light: { '--h-primary-color': '#123', '--h-surface-0': '#fff' },
      dark: { '--h-surface-0': '#000' },
    });
  });

  it('ignores declarations that are not Helix tokens', () => {
    expect(tokensOf(':root{color-scheme:light;--vp-c-brand:#000}')).toEqual({
      light: {},
      dark: {},
    });
  });
});

describe('the Helix tokens (projects/tokens)', () => {
  const helix = resolveTokens(helixTokens).json;

  it('resolve to the full token set, light and dark', () => {
    expect(helix.light['--h-primary-color']).toBeDefined();
    expect(helix.light['--h-button-primary-background']).toBeDefined();
    expect(helix.dark['--h-stone-50']).toBeUndefined(); // primitive: not per scheme
    expect(helix.dark['--h-surface-0']).toBeDefined(); // semantic, per colour scheme
    expect(helix.dark['--h-primary-color']).toBeDefined();
    expect(Object.keys(helix.light).length).toBeGreaterThan(1000);
  });

  it('are Aura with the Helix identity: indigo primary, the sibling-site surfaces in both schemes', () => {
    expect(helix.light['--h-primary-color']).toBe('var(--h-primary-600)');
    expect(helix.light['--h-primary-500']).toBe('var(--h-indigo-500)');
    expect(helix.light['--h-surface-500']).toBe('#67676c');
    expect(helix.dark['--h-surface-500']).toBe('#67676c');
    expect(helix.light['--h-text-color']).toBe('var(--h-surface-600)');
    expect(helix.dark['--h-text-color']).toBe('#dfdfd6');
  });

  it.each([false, true])('export the font families to CSS and JSON (base: %s)', (base) => {
    const expected = {
      '--h-font-family-sans': '"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif',
      '--h-font-family-mono': 'ui-monospace, "SF Mono", menlo, monaco, consolas, monospace',
    };
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    const { stem } = exportPreset('helix', { outDir: dir, base });
    const css = readFileSync(join(dir, `${stem}.css`), 'utf8');
    const json = JSON.parse(readFileSync(join(dir, `${stem}.json`), 'utf8'));
    for (const [name, value] of Object.entries(expected)) {
      expect(css, name).toContain(`${name}:${value};`);
      expect(json.light[name], name).toBe(value);
      expect(json.dark[name], name).toBeUndefined();
    }
    rmSync(dir, { recursive: true });
  });

  it.each([false, true])('export the line length to CSS and JSON (base: %s)', (base) => {
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    const { stem } = exportPreset('helix', { outDir: dir, base });
    const css = readFileSync(join(dir, `${stem}.css`), 'utf8');
    const json = JSON.parse(readFileSync(join(dir, `${stem}.json`), 'utf8'));
    expect(css).toContain('--h-measure-text:80ch;');
    expect(json.light['--h-measure-text']).toBe('80ch');
    expect(json.dark['--h-measure-text']).toBeUndefined();
    rmSync(dir, { recursive: true });
  });

  it.each([false, true])('export the minimum target size to CSS and JSON (base: %s)', (base) => {
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    const { stem } = exportPreset('helix', { outDir: dir, base });
    const css = readFileSync(join(dir, `${stem}.css`), 'utf8');
    const json = JSON.parse(readFileSync(join(dir, `${stem}.json`), 'utf8'));
    expect(css).toContain('--h-target-size-min:24px;');
    expect(json.light['--h-target-size-min']).toBe('24px');
    expect(json.dark['--h-target-size-min']).toBeUndefined();
    rmSync(dir, { recursive: true });
  });

  it.each([false, true])('export the scrollbar tokens to CSS and JSON (base: %s)', (base) => {
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    const { stem } = exportPreset('helix', { outDir: dir, base });
    const json = JSON.parse(readFileSync(join(dir, `${stem}.json`), 'utf8'));
    expect(json.light['--h-scrollbar-width']).toBe('thin');
    expect(json.dark['--h-scrollbar-width']).toBeUndefined();
    expect(json.light['--h-scrollbar-thumb-color']).toBe('var(--h-surface-400)');
    expect(json.light['--h-scrollbar-track-color']).toBe('var(--h-surface-50)');
    expect(json.dark['--h-scrollbar-thumb-color']).toBe('var(--h-surface-500)');
    expect(json.dark['--h-scrollbar-track-color']).toBe('var(--h-surface-900)');
    rmSync(dir, { recursive: true });
  });

  it.each([false, true])(
    'export the type and spacing scales to CSS and JSON (base: %s)',
    (base) => {
      const expected = {
        '--h-font-size-xs': '0.75rem',
        '--h-font-size-sm': '0.875rem',
        '--h-font-size-md': '1rem',
        '--h-font-size-lg': '1.125rem',
        '--h-font-size-xl': '1.25rem',
        '--h-font-size-2xl': '1.5rem',
        '--h-font-size-3xl': '2rem',
        '--h-space-1': '0.25rem',
        '--h-space-2': '0.5rem',
        '--h-space-3': '0.75rem',
        '--h-space-4': '1rem',
        '--h-space-5': '1.25rem',
        '--h-space-6': '1.5rem',
        '--h-space-7': '1.75rem',
        '--h-space-8': '2rem',
      };
      const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
      const { stem } = exportPreset('helix', { outDir: dir, base });
      const css = readFileSync(join(dir, `${stem}.css`), 'utf8');
      const json = JSON.parse(readFileSync(join(dir, `${stem}.json`), 'utf8'));
      for (const [name, value] of Object.entries(expected)) {
        expect(css, name).toContain(`${name}:${value};`);
        expect(json.light[name], name).toBe(value);
        expect(json.dark[name], name).toBeUndefined();
      }
      rmSync(dir, { recursive: true });
    },
  );

  it('export to files for the presets that have data, and refuse the others', () => {
    expect(PRESETS).toEqual(['helix']);
    expect(() => loadTokens('aura')).toThrow(/only helix has token data/);
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    const { css } = exportPreset('helix', { outDir: dir, base: true, darkSelector: '.dark' });
    expect(readFileSync(join(dir, 'helix.base.css'), 'utf8')).toBe(`${css}\n`);
    expect(css).toContain('.dark{--h-');
    expect(css).not.toContain('--h-button-');
    expect(Object.keys(JSON.parse(readFileSync(join(dir, 'helix.base.json'), 'utf8')))).toEqual([
      'light',
      'dark',
    ]);
    rmSync(dir, { recursive: true });
  });
});

describe('helix-palettes', () => {
  it('reduces chroma and keeps lightness', async () => {
    const { hexToOklch, mute } = await import('../helix-palettes.mjs');
    const muted = mute({ 500: '#6366f1' }, 0.65)[500];
    const before = hexToOklch('#6366f1');
    const after = hexToOklch(muted);
    expect(after.C).toBeCloseTo(before.C * 0.65, 2);
    expect(after.L).toBeCloseTo(before.L, 2);
  });

  it('round-trips a hex colour', async () => {
    const { hexToOklch, oklchToHex } = await import('../helix-palettes.mjs');
    expect(oklchToHex(hexToOklch('#4f46e5'))).toBe('#4f46e5');
  });
});

describe('helix-palettes covers the theme service', () => {
  it('mutes every primary colour the theme service offers', async () => {
    const { readFileSync } = await import('node:fs');
    const { SCALES } = await import('../helix-palettes.mjs');
    const source = readFileSync(
      resolve(__dirname, '../../projects/ui/src/lib/theme/theme.ts'),
      'utf8',
    );
    const offered = [
      ...(/HX_PRIMARY_COLORS = \[([\s\S]*?)\] as const/.exec(source)?.[1] ?? '').matchAll(
        /'([a-z]+)'/g,
      ),
    ]
      .map((m) => m[1])
      .filter((color) => color !== 'noir'); // noir is the surface scale, not a colour scale
    expect(offered.length).toBe(16);
    expect(offered.filter((c) => !SCALES.includes(c))).toEqual([]);
  });
});
