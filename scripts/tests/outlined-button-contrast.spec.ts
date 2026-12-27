import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { helixTokens } from '../../projects/tokens/src/index.ts';
import { HX_THEME_PRESETS } from '../../projects/ui/src/lib/theme/presets.ts';
import { resolveTokens } from '../tokens/resolve.mjs';

// Outlined buttons have no background: the border is what marks them as a control (WCAG 2.2, 1.4.11). It is at
// least 3:1 on the panel, card and overlay surfaces in the light and the dark theme, for every severity and every
// primary color: those of the bundled presets and those of `HxTheme.setPrimary` (#1786).
const tokens = resolveTokens(helixTokens).json as Record<'light' | 'dark', Record<string, string>>;
const themeSource = readFileSync(
  resolve(__dirname, '../../projects/ui/src/lib/theme/theme.ts'),
  'utf8',
);

// `theme.ts` needs Angular, so the names are read from its text
const namedColors = /HX_PRIMARY_COLORS = \[([^\]]*)\]/
  .exec(themeSource)![1]
  .match(/[a-z]+/g) as string[];

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SEVERITIES = Object.keys(helixTokens.components.button.colorScheme.light.outlined);

/** What `HxTheme` writes over `tokens.css` for a primary color: its 11 steps (`noir`: the surface steps). */
const scale = (step: (n: number) => string) =>
  Object.fromEntries(STEPS.map((n) => [`--h-primary-${n}`, step(n)]));

const primaries: [string, Record<string, string>][] = [
  ...namedColors.map((name): [string, Record<string, string>] => [
    name,
    scale((n) => `var(--h-${name === 'noir' ? 'surface' : name}-${n})`),
  ]),
  ...Object.entries(HX_THEME_PRESETS).map(([preset, { primary }]) => {
    const steps =
      typeof primary === 'string'
        ? scale((n) => `var(--h-${primary}-${n})`)
        : scale((n) => primary[n as keyof typeof primary]);
    return [`the preset ${preset}`, steps] as [string, Record<string, string>];
  }),
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe.each(['light', 'dark'] as const)('outlined button border, %s theme', (scheme) => {
  /** The hex color of a token, with the primary color's overrides in front of the theme. */
  function hex(name: string, primary: Record<string, string>): string {
    const value = primary[name] ?? tokens[scheme][name] ?? tokens.light[name];
    const ref = /^var\((--[\w-]+)\)$/.exec(value);
    if (ref) return hex(ref[1], primary);
    if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${name} is not a colour: ${value}`);
    return value;
  }

  describe.each(primaries)('with %s as primary', (_name, primary) => {
    it.each(SEVERITIES)('%s is 3:1 on panel, card and overlay', (severity) => {
      const border = hex(`--h-button-outlined-${severity}-border-color`, primary);
      for (const surface of ['panel', 'card', 'overlay']) {
        const ratio = contrast(border, hex(`--h-surface-${surface}`, primary));
        expect(ratio, surface).toBeGreaterThanOrEqual(3);
      }
    });
  });
});
