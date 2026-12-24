import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { helixTokens } from '../../projects/tokens/src/index.ts';
import { resolveTokens } from '../tokens/resolve.mjs';

// hx-status-bar (#1736): text and items are at least 4.5:1 in every tone, in the light and the dark theme. The colors
// are read from styles.css and resolved with the tokens, so a changed rule is measured as it is written.
const tokens = resolveTokens(helixTokens).json as Record<'light' | 'dark', Record<string, string>>;
const css = readFileSync(
  resolve(__dirname, '../../projects/app/styles/styles.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '');

type Scheme = 'light' | 'dark';
type Color = [number, number, number, number];

/** The value of `property` in the rule whose selector list is, or starts with, `selector`. */
function declared(selector: string, property: string): string {
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (match[1].trim().replace(/\s+/g, ' ') !== selector) continue;
    const found = new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+);`).exec(match[2]);
    if (found) return found[1].trim();
  }
  throw new Error(`no ${property} in ${selector}`);
}

/** A CSS color: hex, `rgba()`, `var()` with fallbacks and `color-mix(in srgb, x, transparent n%)`. */
function color(scheme: Scheme, value: string): Color {
  const ref = /^var\((--[\w-]+)(?:,\s*(.+))?\)$/.exec(value);
  if (ref) {
    const next = tokens[scheme][ref[1]] ?? tokens.light[ref[1]] ?? ref[2];
    if (!next) throw new Error(`unknown token: ${ref[1]}`);
    return color(scheme, next);
  }
  const mix = /^color-mix\(in srgb, (.+), transparent (\d+)%\)$/.exec(value);
  if (mix) {
    const [r, g, b] = color(scheme, mix[1]);
    return [r, g, b, 1 - Number(mix[2]) / 100];
  }
  if (value === 'black') return [0, 0, 0, 1];
  const shade = /^color-mix\(in srgb, black (\d+)%, transparent\)$/.exec(value);
  if (shade) return [0, 0, 0, Number(shade[1]) / 100];
  if (value === 'white') return [255, 255, 255, 1];
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`not a colour: ${value}`);
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16));
  return [r, g, b, 1];
}

const over = ([r, g, b, a]: Color, [br, bg, bb]: Color): Color => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
  1,
];

function contrast(a: Color, b: Color): number {
  const luminance = (c: Color) => {
    const [r, g, bl] = c.slice(0, 3).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe.each(['light', 'dark'] as const)('hx-status-bar contrast, %s theme', (scheme) => {
  const of = (selector: string, property = 'color') => color(scheme, declared(selector, property));
  const token = (name: string) => color(scheme, `var(${name})`);
  const ratio = (text: Color, background: Color) => contrast(over(text, background), background);

  describe('neutral', () => {
    const bar = () => of('.hx-status-bar', 'background');

    it.each(['.hx-status-bar', '.hx-status-warn', '.hx-status-error', '.hx-status-accent'])(
      'the text of %s',
      (selector) => expect(ratio(of(selector), bar())).toBeGreaterThanOrEqual(4.5),
    );

    it('a hovered button', () => {
      const hover = 'button.hx-status-control:hover:not(:disabled)';
      expect(ratio(of(hover), of(hover, 'background'))).toBeGreaterThanOrEqual(4.5);
    });

    // The colors are those of hx-environment-badge in helix-ui; its warn text is 80% tag color and 20% text color.
    it.each(['success', 'info', 'warn', 'danger'])('the %s environment badge', (severity) => {
      const background = over(token(`--h-tag-${severity}-background`), bar());
      let text = token(`--h-tag-${severity}-color`);
      if (severity === 'warn') {
        const body = token('--h-text-color');
        text = [0, 1, 2, 3].map((i) => text[i] * 0.8 + body[i] * 0.2) as Color;
      }
      expect(ratio(text, background)).toBeGreaterThanOrEqual(4.5);
    });

    it('the channel badge', () => {
      expect(
        ratio(of('.hx-status-channel'), of('.hx-status-channel', 'background')),
      ).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe.each(['staging', 'production', 'success', 'danger'])('%s', (tone) => {
    const fill = () => of(`.hx-status-bar-${tone}`, '--hx-status-bar-fill');
    const text = () => of('.hx-status-bar-tinted');

    it('text and items', () => expect(ratio(text(), fill())).toBeGreaterThanOrEqual(4.5));

    it('a hovered button', () => {
      const hover =
        '.hx-status-bar-tinted button.hx-status-control:hover:not(:disabled, .hx-status-popover *)';
      expect(ratio(of(hover), over(of(hover, 'background'), fill()))).toBeGreaterThanOrEqual(4.5);
    });

    it('the channel and environment badges', () => {
      const badge =
        '.hx-status-bar-tinted :is(.hx-status-channel, .hx-environment-badge .hx-tag):not(.hx-status-popover *)';
      expect(declared(badge, 'color')).toBe('var(--hx-status-bar-fill)');
      expect(ratio(fill(), of(badge, 'background'))).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('gives the items on a filled bar the color of the bar, not their own', () => {
    expect(
      declared(
        '.hx-status-bar-tinted :is(.hx-status-warn, .hx-status-error, .hx-status-accent):not(.hx-status-popover *)',
        'color',
      ),
    ).toBe('inherit');
  });
});
