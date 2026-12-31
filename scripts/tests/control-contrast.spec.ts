import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { helixTokens } from '../../projects/tokens/src/index.ts';
import { HX_THEME_PRESETS } from '../../projects/ui/src/lib/theme/presets.ts';
import { HX_SURFACES } from '../../projects/ui/src/lib/theme/surfaces.ts';
import { resolveTokens, variableName } from '../tokens/resolve.mjs';

// What makes a control recognizable (its border, its track) keeps 3:1 (WCAG 2.2, 1.4.11) on the panel, card and
// overlay surfaces, in both themes, with every preset and surface scale (#1818). This is the list of the controls:
// a component with a border or track token is either in CONTROLS or in NOT_CONTROLS.
const tokens = resolveTokens(helixTokens).json as Record<'light' | 'dark', Record<string, string>>;

interface Control {
  /** Tokens that mark the control: 3:1 on every surface. */
  boundary: string[];
  /** Border tokens of the component that do not mark the control: lines of its popup, and states. */
  other?: RegExp;
}

/** The border of a field: at rest, hovered and invalid. */
const field = (name: string, ...more: string[]): string[] => [
  `--h-${name}-border-color`,
  `--h-${name}-invalid-border-color`,
  ...more.map((state) => `--h-${name}-${state}-border-color`),
];

/** The popup of a control is a panel, and the focus ring marks focus. */
const POPUP = /-overlay-|-focus-/;

const SEVERITIES = Object.keys(helixTokens.components.button.colorScheme.light.root);

const CONTROLS: Record<string, Control> = {
  autocomplete: {
    boundary: [
      ...field('autocomplete', 'hover'),
      '--h-autocomplete-dropdown-border-color',
      '--h-autocomplete-dropdown-hover-border-color',
      '--h-autocomplete-dropdown-active-border-color',
    ],
    other: POPUP,
  },
  button: {
    boundary: [
      '--h-button-secondary-border-color',
      '--h-button-secondary-hover-border-color',
      '--h-button-secondary-active-border-color',
      ...Object.keys(helixTokens.components.button.colorScheme.light.outlined).map(
        (severity) => `--h-button-outlined-${severity}-border-color`,
      ),
    ],
    // the other filled buttons are told apart by their fill
    other: new RegExp(
      `^--h-button-(${SEVERITIES.filter((s) => s !== 'secondary').join('|')})-(hover-|active-)?border-color$`,
    ),
  },
  cascadeselect: { boundary: field('cascadeselect', 'hover'), other: POPUP },
  checkbox: { boundary: field('checkbox', 'hover'), other: /checked|focus/ },
  datepicker: {
    boundary: [
      '--h-datepicker-dropdown-border-color',
      '--h-datepicker-dropdown-hover-border-color',
      '--h-datepicker-dropdown-active-border-color',
    ],
    other: /-(panel|header|group|buttonbar|time-picker)-/,
  },
  inputchips: { boundary: field('inputchips', 'hover'), other: POPUP },
  inputgroup: { boundary: ['--h-inputgroup-addon-border-color'] },
  inputnumber: {
    boundary: [
      '--h-inputnumber-button-border-color',
      '--h-inputnumber-button-hover-border-color',
      '--h-inputnumber-button-active-border-color',
    ],
  },
  inputtext: { boundary: field('inputtext', 'hover'), other: POPUP },
  listbox: { boundary: field('listbox') },
  multiselect: { boundary: field('multiselect', 'hover'), other: POPUP },
  radiobutton: { boundary: field('radiobutton', 'hover'), other: /checked|focus/ },
  select: { boundary: field('select', 'hover'), other: POPUP },
  selectbutton: { boundary: ['--h-selectbutton-invalid-border-color'] },
  slider: {
    boundary: [
      '--h-slider-track-background',
      '--h-slider-handle-background',
      '--h-slider-handle-hover-background',
    ],
  },
  terminal: { boundary: ['--h-terminal-border-color'] },
  textarea: { boundary: field('textarea', 'hover'), other: POPUP },
  togglebutton: {
    boundary: [
      '--h-togglebutton-border-color',
      '--h-togglebutton-checked-border-color',
      '--h-togglebutton-invalid-border-color',
    ],
    other: /disabled/,
  },
  toggleswitch: {
    // the track is the background of the switch; its border is transparent
    boundary: [
      '--h-toggleswitch-background',
      '--h-toggleswitch-hover-background',
      '--h-toggleswitch-invalid-border-color',
    ],
    other: /^--h-toggleswitch-(checked-)?(hover-)?border-color$/,
  },
  treeselect: { boundary: field('treeselect', 'hover'), other: POPUP },
};

/** Their borders are lines around panels, cards, messages and items, or dividers. */
const NOT_CONTROLS = [
  'accordion',
  'avatar',
  'card',
  'colorpicker',
  'confirmpopup',
  'contextmenu',
  'datatable',
  'dataview',
  'dialog',
  'divider',
  'dock',
  'drawer',
  'editor',
  'fieldset',
  'fileupload',
  'galleria',
  'image',
  'imagecompare',
  'inlinemessage',
  'kbd',
  'megamenu',
  'menu',
  'menubar',
  'message',
  'organizationchart',
  'panel',
  'panelmenu',
  'password',
  'popover',
  'splitter',
  'stepper',
  'steps',
  'tabbar',
  'tabmenu',
  'tabs',
  'tabview',
  'tieredmenu',
  'timeline',
  'toast',
  'toolbar',
  'treetable',
];

/** The border and track tokens of a component. */
function markingTokens(name: string, tree: object, path: string[] = [name]): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const next = [...path, key];
    if (typeof value === 'object') return markingTokens(name, value, next);
    const variable = variableName(next);
    return /border-color$|-(track|rail)-.*(background|color)$/.test(variable) ? [variable] : [];
  });
}

type Scheme = 'light' | 'dark';
type Theme = Record<string, string>;
type Rgb = number[];

/** What `HxTheme` writes over `tokens.css` for a preset's primary color and a surface scale. */
const themes: [string, Theme][] = Object.entries(HX_THEME_PRESETS).flatMap(
  ([preset, { primary }]) =>
    [null, ...Object.keys(HX_SURFACES)].map((surface): [string, Theme] => {
      const overrides: Theme = {};
      for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
        overrides[`--h-primary-${step}`] =
          typeof primary === 'string'
            ? `var(--h-${primary}-${step})`
            : primary[step as keyof typeof primary];
      }
      const scale = surface ? HX_SURFACES[surface as keyof typeof HX_SURFACES] : {};
      for (const [step, value] of Object.entries(scale)) overrides[`--h-surface-${step}`] = value;
      return [`preset ${preset}, surface ${surface ?? 'helix'}`, overrides];
    }),
);

/** The presets as they come: their primary color on the Helix surfaces. */
const presets = themes.filter(([name]) => name.endsWith('surface helix'));

/** The color of a CSS value: hex, `var()` of a token, or `color-mix()` of two of them in sRGB. */
function color(scheme: Scheme, theme: Theme, value: string): Rgb {
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16));
  }
  const ref = /^var\((--[\w-]+)\)$/.exec(value);
  if (ref) return token(scheme, theme, ref[1]);
  const mix = /^color-mix\(in srgb, (var\([^)]+\)) (\d+)%, (var\([^)]+\))\)$/.exec(value);
  if (!mix) throw new Error(`not a color: ${value}`);
  const [a, b] = [color(scheme, theme, mix[1]), color(scheme, theme, mix[3])];
  const share = Number(mix[2]) / 100;
  return a.map((channel, i) => channel * share + b[i] * (1 - share));
}

function token(scheme: Scheme, theme: Theme, name: string): Rgb {
  const value = theme[name] ?? tokens[scheme][name] ?? tokens.light[name];
  if (value === undefined) throw new Error(`no token ${name}`);
  return color(scheme, theme, value);
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ['--h-surface-panel', '--h-surface-card', '--h-surface-overlay'];

describe('the list of controls', () => {
  it('has every component with a border or track token', () => {
    const listed = [...Object.keys(CONTROLS), ...NOT_CONTROLS];
    const missing = Object.entries(helixTokens.components)
      .filter(([name, tree]) => markingTokens(name, tree).length > 0 && !listed.includes(name))
      .map(([name]) => name);
    expect(missing).toEqual([]);
  });

  it.each(Object.entries(CONTROLS))('%s sorts every border and track token', (name, control) => {
    const tree = helixTokens.components[name as keyof typeof helixTokens.components];
    const unsorted = markingTokens(name, tree).filter(
      (variable) => !control.boundary.includes(variable) && !control.other?.test(variable),
    );
    expect(unsorted).toEqual([]);
  });
});

describe.each(['light', 'dark'] as const)('controls, %s theme', (scheme) => {
  describe.each(themes)('%s', (_name, theme) => {
    it.each(Object.entries(CONTROLS))('%s is 3:1 on panel, card and overlay', (_c, control) => {
      for (const variable of control.boundary) {
        for (const surface of SURFACES) {
          const ratio = contrast(token(scheme, theme, variable), token(scheme, theme, surface));
          expect(ratio, `${variable} on ${surface}`).toBeGreaterThanOrEqual(3);
        }
      }
    });

    it.each(['', 'hover-'])('the handle of a switch is 3:1 on its %strack', (state) => {
      const handle = token(scheme, theme, `--h-toggleswitch-handle-${state}background`);
      const track = token(scheme, theme, `--h-toggleswitch-${state}background`);
      expect(contrast(handle, track)).toBeGreaterThanOrEqual(3);
    });

    it('a hovered border differs from the resting one', () => {
      expect(token(scheme, theme, '--h-border-control-hover')).not.toEqual(
        token(scheme, theme, '--h-border-control'),
      );
    });
  });

  // the text of a filled button: 4.5:1 (WCAG 2.2, 1.4.3), with the primary color and surface of each preset
  describe.each(presets)('filled buttons, %s', (_name, theme) => {
    it.each(SEVERITIES)('%s has 4.5:1 text at rest, hovered and pressed', (severity) => {
      for (const state of ['', 'hover-', 'active-']) {
        const ratio = contrast(
          token(scheme, theme, `--h-button-${severity}-${state}color`),
          token(scheme, theme, `--h-button-${severity}-${state}background`),
        );
        expect(ratio, state || 'rest').toBeGreaterThanOrEqual(4.5);
      }
    });
  });
});

describe.each(['light', 'dark'] as const)('chosen and outlined buttons, %s theme', (scheme) => {
  it.each(themes)('the chosen option is told from the others, %s', (_name, theme) => {
    const value = (name: string) => token(scheme, theme, `--h-togglebutton-${name}`);
    const chosen = value('checked-background');
    expect(contrast(chosen, value('background'))).toBeGreaterThanOrEqual(3);
    expect(contrast(chosen, value('hover-background'))).toBeGreaterThanOrEqual(3);
  });

  it.each(presets)('the text of the chosen option is 4.5:1, %s', (_name, theme) => {
    const value = (name: string) => token(scheme, theme, `--h-togglebutton-${name}`);
    for (const text of ['checked-color', 'icon-checked-color']) {
      expect(contrast(value(text), value('checked-background')), text).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(presets)(
    'the text of an outlined button is 4.5:1 on every surface, %s',
    (_name, theme) => {
      for (const severity of Object.keys(
        helixTokens.components.button.colorScheme.light.outlined,
      )) {
        const text = token(scheme, theme, `--h-button-outlined-${severity}-color`);
        for (const surface of SURFACES) {
          const ratio = contrast(text, token(scheme, theme, surface));
          expect(ratio, `${severity} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
        // in dark the hovered background is a see-through tint of the text color
        if (scheme === 'dark') continue;
        const hovered = token(scheme, theme, `--h-button-outlined-${severity}-hover-background`);
        expect(contrast(text, hovered), `${severity}, hovered`).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});

describe('controls drawn by a stylesheet of their own', () => {
  it('the side of the quick date range reads the control border', () => {
    const scss = readFileSync(
      resolve(__dirname, '../../projects/ui/styles/date-range-quick-select.scss'),
      'utf8',
    );
    const rule = /\.hx-date-range-quick-select-side-line \{([^}]*)\}/.exec(scss)![1];
    expect(rule).toContain('border: 1px solid var(--h-border-control);');
  });
});
