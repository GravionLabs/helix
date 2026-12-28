import { describe, expect, it } from 'vitest';
import { helixTokens } from '../../projects/tokens/src/index.ts';
import { componentStyles } from '../build-ui-css.mjs';
import { resolveTokens } from '../tokens/resolve.mjs';

// Page header, stat card, empty state and environment badge (#1734): plain CSS on tokens, and every text colour is
// at least 4.5:1 against what is behind it, in the light and the dark theme.
const NAMES = ['empty-state', 'environment-badge', 'page-header', 'stat-card'];
const tokens = resolveTokens(helixTokens).json as Record<'light' | 'dark', Record<string, string>>;
type Scheme = 'light' | 'dark';
type Rgb = number[];

function value(scheme: Scheme, name: string): string {
  let v = tokens[scheme][name] ?? tokens.light[name];
  for (let i = 0; i < 10 && v?.startsWith('var('); i++) {
    const next = v.slice(4, -1);
    v = tokens[scheme][next] ?? tokens.light[next];
  }
  return v;
}

function rgb(scheme: Scheme, color: string): Rgb {
  const v = color.startsWith('--') ? value(scheme, color) : color;
  if (!/^#[0-9a-f]{6}$/i.test(v ?? '')) throw new Error(`${color} is no hex: ${v}`);
  return [1, 3, 5].map((i) => Number.parseInt(v.slice(i, i + 2), 16));
}

/** The background of a tag: a colour, or in the dark theme a `color-mix` of it with transparent over `under`. */
function background(scheme: Scheme, name: string, under: Rgb): Rgb {
  const v = value(scheme, name);
  const mix = /^color-mix\(in srgb, (.+), transparent (\d+)%\)$/.exec(v);
  if (!mix) return rgb(scheme, v);
  const inner = mix[1].startsWith('var(') ? mix[1].slice(4, -1) : mix[1];
  const alpha = 1 - Number(mix[2]) / 100;
  return rgb(scheme, inner).map((c, i) => c * alpha + under[i] * (1 - alpha));
}

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const styles = componentStyles().filter((s: { name: string }) => NAMES.includes(s.name)) as {
  name: string;
  css: string;
}[];

describe('page part stylesheets', () => {
  it('are one file each, without Tailwind or an icon font', () => {
    expect(styles.map((s) => s.name)).toEqual(NAMES);
    for (const { css } of styles) {
      expect(css).not.toMatch(/@apply|@tailwind|theme\(|primeicons|\.pi\b/);
    }
  });

  it('style the classes the trend and the environment badge set', () => {
    const css = styles.map((s) => s.css).join('\n');
    for (const name of ['trend-up', 'trend-down', 'arrow']) {
      expect(css).toContain(`.hx-stat-card-${name}`);
    }
    expect(css).not.toMatch(/\.hx-[\w-]+(--|__)/);
  });

  describe('of the stat card', () => {
    const css = styles.find((s) => s.name === 'stat-card')?.css ?? '';
    const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
      ([, selectors, body]) => ({
        selectors: selectors.split(',').map((s) => s.trim()),
        declarations: body
          .split(';')
          .map((d) => d.trim())
          .filter(Boolean),
      }),
    );
    const position = (selector: string) => rules.findIndex((r) => r.selectors.includes(selector));
    const declarations = (selector: string) => rules[position(selector)]?.declarations;

    it('draws the icon box of a secondary card in the muted colour', () => {
      expect(declarations('.hx-stat-card-secondary')).toEqual([
        '--hx-stat-accent: var(--h-text-muted-color)',
        '--hx-stat-accent-bg: color-mix(in srgb, var(--h-text-muted-color) 12%, transparent)',
      ]);
    });

    // Same specificity as the direction rules, so only the order lets `trendSeverity` win over them
    it.each([
      ['success', '--h-tag-success-color'],
      ['warn', '--h-tag-warn-color'],
      ['danger', '--h-tag-danger-color'],
      ['secondary', '--h-text-muted-color'],
    ])('colours the arrow and value of a %s trend over its direction', (severity, token) => {
      for (const part of ['arrow', 'trend-value']) {
        const selector = `.hx-stat-card-trend-${severity} .hx-stat-card-${part}`;
        expect(declarations(selector)).toEqual([`color: var(${token})`]);
        for (const direction of ['up', 'down']) {
          const overridden = position(`.hx-stat-card-trend-${direction} .hx-stat-card-${part}`);
          expect(overridden).toBeGreaterThanOrEqual(0);
          expect(position(selector)).toBeGreaterThan(overridden);
        }
      }
    });
  });

  it('colour text only with the tokens the contrast test covers', () => {
    const colors = styles.flatMap((s) =>
      [...s.css.matchAll(/(?<![\w-])color:\s*([^;]+);/g)].map((m) => m[1]),
    );
    // `--hx-stat-accent` colours the icon box of the stat card, which is no text; the mix is the warn badge
    expect([...new Set(colors)].sort()).toEqual([
      'color-mix(in srgb, var(--h-tag-warn-color), var(--h-text-color) 20%)',
      'var(--h-tag-danger-color)',
      'var(--h-tag-success-color)',
      'var(--h-tag-warn-color)',
      'var(--h-text-color)',
      'var(--h-text-muted-color)',
      'var(--hx-stat-accent)',
    ]);
  });
});

describe.each(['light', 'dark'] as const)('page part contrast, %s theme', (scheme) => {
  const surfaces = ['--h-content-background', '--h-card-background'];

  it.each([
    '--h-text-color',
    '--h-text-muted-color',
    '--h-tag-success-color',
    '--h-tag-warn-color',
    '--h-tag-danger-color',
  ])('%s is readable on the page and on a card', (color) => {
    for (const surface of surfaces) {
      expect(contrast(rgb(scheme, color), rgb(scheme, surface))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the neutral icon of a stat card is readable on its tint', () => {
    for (const surface of surfaces) {
      const icon = rgb(scheme, '--h-text-muted-color');
      // `--hx-stat-accent-bg` of `.hx-stat-card-secondary`: 12% of the muted colour over the card
      const tint = rgb(scheme, surface).map((c, i) => icon[i] * 0.12 + c * 0.88);
      expect(contrast(icon, tint)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['success', 'info', 'warn', 'danger'])(
    'the text of a %s environment badge is readable',
    (severity) => {
      for (const surface of surfaces) {
        const bg = background(scheme, `--h-tag-${severity}-background`, rgb(scheme, surface));
        const tag = rgb(scheme, `--h-tag-${severity}-color`);
        // the warn badge mixes 20% of the text colour in (environment-badge.scss)
        const body = rgb(scheme, '--h-text-color');
        const text = severity === 'warn' ? tag.map((c, i) => c * 0.8 + body[i] * 0.2) : tag;
        expect(contrast(text, bg)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});
