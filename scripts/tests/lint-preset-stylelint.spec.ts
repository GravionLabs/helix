import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import stylelint, { type Config } from 'stylelint';
import { describe, expect, it } from 'vitest';
import { helixTokens } from '../../projects/tokens/src/index';
// @ts-expect-error plain .mjs module without types
import { resolveTokens } from '../tokens/resolve.mjs';
// @ts-expect-error plain .mjs module without types
import preset, { CONTROL_TOKEN_GROUPS, helixAllow } from '../../projects/lint/stylelint.mjs';

// #1212: the Stylelint part of the lint preset (ADR 0009), run through the Stylelint Node API on fixtures.
const ROOT = resolve(__dirname, '../..');
const FIXTURES = 'scripts/tests/fixtures/lint-preset';
const config = preset as Config;

async function lint(options: stylelint.LinterOptions) {
  const { results } = await stylelint.lint({ cwd: ROOT, config, ...options });
  expect(results).toHaveLength(1);
  expect(results[0].invalidOptionWarnings).toEqual([]);
  return results[0].warnings.map((warning) => warning.rule);
}

// the fixtures are ignored by the repository's own config, not by the preset
const lintFixture = (file: string, overrides: Config['overrides'] = []) =>
  lint({ files: `${FIXTURES}/${file}`, config: { ...config, overrides } });

const lintFontSize = (value: string) => lint({ code: `a { font-size: ${value}; }` });

const FONT_SIZE = 'declaration-property-value-allowed-list';
const CONTROL_SELECTOR = 'selector-disallowed-list';
const CONTROL_COLOR = 'property-disallowed-list';

// components of the tokens that are no control: a new component goes here or into CONTROL_TOKEN_GROUPS of the preset
const NOT_CONTROLS = (
  'accordion avatar badge blockui breadcrumb card carousel chip confirmdialog confirmpopup contextmenu datatable ' +
  'dataview dialog divider dock drawer editor fieldset fileupload galleria image imagecompare inlinemessage inplace ' +
  'kbd listRow megamenu menu menubar message metergroup orderlist organizationchart overlaybadge paginator panel ' +
  'panelmenu picklist popover progressbar progressspinner ripple scrollpanel skeleton splitter stepper steps tabbar ' +
  'tabmenu tabs tabview tag terminal tieredmenu timeline toast toolbar tooltip tree treetable virtualscroller'
).split(' ');

describe('helix-lint Stylelint preset', () => {
  it('sets only its five rules, without extends or formatting rules', () => {
    expect(Object.keys(config)).toEqual(['rules']);
    expect(Object.keys(config.rules ?? {}).sort()).toEqual([
      'color-no-hex',
      FONT_SIZE,
      'function-disallowed-list',
      CONTROL_COLOR,
      CONTROL_SELECTOR,
    ]);
  });

  it.each([
    'hex-pass.css',
    'color-function-pass.css',
    'font-size-token-pass.css',
    'font-size-keyword-pass.css',
    'font-size-calc-pass.css',
    'font-size-clamp-pass.css',
    'control-selector-pass.css',
    'control-token-pass.css',
  ])('passes %s', async (file) => {
    expect(await lintFixture(file)).toEqual([]);
  });

  it.each([
    ['hex-fail.css', 'color-no-hex'],
    ['rgb-fail.css', 'function-disallowed-list'],
    ['rgba-fail.css', 'function-disallowed-list'],
    ['hsl-fail.css', 'function-disallowed-list'],
    ['hsla-fail.css', 'function-disallowed-list'],
    ['font-size-px-fail.css', FONT_SIZE],
    ['font-size-rem-fail.css', FONT_SIZE],
    ['font-size-component-token-fail.css', FONT_SIZE],
    ['font-size-calc-rem-fail.css', FONT_SIZE],
    ['control-selector-fail.css', CONTROL_SELECTOR],
    ['control-selector-descendant-fail.css', CONTROL_SELECTOR],
  ])('reports %s', async (file, rule) => {
    expect(await lintFixture(file)).toEqual([rule]);
  });

  it('reports every declaration of control-token-fail.css', async () => {
    const declared = readFileSync(resolve(ROOT, FIXTURES, 'control-token-fail.css'), 'utf8').match(
      /--h-[a-z-]+(?=:)/g,
    );
    const rules = await lintFixture('control-token-fail.css');
    expect(rules).toEqual(declared?.map(() => CONTROL_COLOR));
  });

  it('names the token and what to do about it', async () => {
    const { results } = await stylelint.lint({
      config,
      code: ':root { --h-button-secondary-border-color: red; }',
    });
    const [{ text }] = results[0].warnings;
    expect(text).toContain('"--h-button-secondary-border-color"');
    expect(text).toContain('leave the color to Helix');
    expect(text).toContain('set the role of the theme');
    expect(text).toContain('`helixAllow` entry with a reason');
  });

  it('classifies every component of the tokens as a control or not', () => {
    const groups = (CONTROL_TOKEN_GROUPS as string[]).filter((group) => group !== 'form-field');
    expect([...groups, ...NOT_CONTROLS].sort()).toEqual(Object.keys(helixTokens.components).sort());
  });

  it('reports exactly the color tokens that the controls have', async () => {
    const tokens: Record<string, string> = resolveTokens(helixTokens, { darkSelector: '.app-dark' })
      .json.light;
    const prefix = new RegExp(`^--h-(${(CONTROL_TOKEN_GROUPS as string[]).join('|')})-`);
    const names = Object.keys(tokens).filter((name) => prefix.test(name));
    const colors = names.filter((name) => /-(color|background)$/.test(name));
    const { results } = await stylelint.lint({
      config,
      code: `:root {\n${names.map((name) => `${name}: inherit;`).join('\n')}\n}`,
    });
    expect(results[0].warnings.map((warning) => warning.text.split('"')[1])).toEqual(colors);
    // no color hides under another suffix (a shadow is no color of the control itself)
    const hidden = names.filter(
      (name) =>
        !colors.includes(name) &&
        !name.endsWith('-shadow') &&
        /#[0-9a-f]{3}|rgb|-color\)|-background\)|--h-(primary|surface)-/i.test(tokens[name]),
    );
    expect(hidden).toEqual([]);
  });

  it.each([
    ['button', '`hx-button` or `hx-list-row`'],
    ['input', '`hx-input` or `hx-checkbox` or `hx-radio` or `hx-switch`'],
    ['select', '`hx-select`'],
    ['textarea', '`hx-input`'],
    ['progress', '`hx-progress-bar`'],
  ])('names the Helix primitive for a %s selector', async (element, primitive) => {
    const { results } = await stylelint.lint({ config, code: `${element} { margin: 0; }` });
    expect(results[0].warnings.map((warning) => warning.text)).toEqual([
      expect.stringContaining(`use ${primitive}`),
    ]);
  });

  it.each([
    '.x > input[type="text"]',
    '.x:hover,\ntextarea',
    ':host select',
    '.x:has(> progress)',
    'BUTTON.primary',
  ])('reports the selector %j', async (selector) => {
    expect(await lint({ code: `${selector} { margin: 0; }` })).toEqual([CONTROL_SELECTOR]);
  });

  it('reports a nested control selector', async () => {
    expect(await lint({ code: '.x { button { margin: 0; } }' })).toEqual([CONTROL_SELECTOR]);
  });

  it.each([
    'initial',
    'unset',
    'revert',
    'smaller',
    'larger',
    'var( --h-font-size-3xl )',
    'calc((var(--h-font-size-md) + var(--h-font-size-xs)) / 2)',
    'clamp(\n    var(--h-font-size-sm),\n    var(--h-font-size-md),\n    var(--h-font-size-lg)\n  )',
  ])('allows the font size %j', async (value) => {
    expect(await lintFontSize(value)).toEqual([]);
  });

  it.each([
    '1em',
    '120%',
    'large',
    'var(--font-size)',
    'var(--h-font-size-sm, 14px)',
    'calc(2 * 7px)',
    'calc(1)',
    'calc(var(--h-font-size-md) + 1em)',
    'calc(var(--h-font-size-md) + 1vw)',
    'calc(var(--h-font-size-md) + var(--gap))',
    'clamp(var(--h-font-size-sm), 2vw, var(--h-font-size-lg))',
    'min(var(--h-font-size-sm), var(--h-font-size-lg))',
    'calc(var(--h-font-size-md)) 12px',
  ])('rejects the font size %j', async (value) => {
    expect(await lintFontSize(value)).toEqual([FONT_SIZE]);
  });
});

describe('helixAllow (Stylelint)', () => {
  const reason = 'Brand color of the legacy logo';
  const entry = { files: ['**/hex-*.css'], rules: ['color-no-hex'], reason };

  it('turns an entry into an overrides entry', () => {
    expect(helixAllow(entry)).toEqual({ files: entry.files, rules: { 'color-no-hex': null } });
  });

  it('turns off the named rules for the files and no others', async () => {
    const overrides = [helixAllow(entry)];
    expect(await lintFixture('hex-fail.css', overrides)).toEqual([]);
    expect(await lintFixture('rgb-fail.css', overrides)).toEqual(['function-disallowed-list']);
  });

  it('lets a file of an entry set the color of a control, and no other file', async () => {
    const entry = { files: ['**/control-token-fail.css'], rules: [CONTROL_COLOR], reason };
    expect(await lintFixture('control-token-fail.css', [helixAllow(entry)])).toEqual([]);
    const other = { ...entry, files: ['**/host-theme.css'] };
    expect(await lintFixture('control-token-fail.css', [helixAllow(other)])).toContain(
      CONTROL_COLOR,
    );
  });

  it('lets a file of an entry select a raw control', async () => {
    const entry = { files: ['**/control-selector-*.css'], rules: [CONTROL_SELECTOR], reason };
    expect(await lintFixture('control-selector-fail.css', [helixAllow(entry)])).toEqual([]);
  });

  it('keeps the rules it does not name', async () => {
    const overrides = [helixAllow({ ...entry, files: ['**/rgb-fail.css'] })];
    expect(await lintFixture('rgb-fail.css', overrides)).toEqual(['function-disallowed-list']);
  });

  it.each([undefined, '', '   '])('rejects an entry with the reason %j', (value) => {
    expect(() => helixAllow({ ...entry, reason: value })).toThrow(/reason/);
  });

  it.each(['files', 'rules'])('rejects an entry without %s', (key) => {
    expect(() => helixAllow({ ...entry, [key]: [] })).toThrow(key);
    expect(() => helixAllow({ ...entry, [key]: undefined })).toThrow(key);
  });
});
