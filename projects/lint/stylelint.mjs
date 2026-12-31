// The Stylelint config of the Helix lint preset (ADR 0008, ADR 0009): colors and font sizes come from the tokens,
// app styles do not select a raw form control by its type and do not set the colors of a Helix control.
// No `extends` and no formatting rules: an app adds the preset next to its own base config.
import { assertAllowEntry } from './allow.mjs';
import { HELIX_CONTROLS } from './rules/no-raw-control.mjs';

/** A type scale token, without a fallback value. */
const TOKEN = String.raw`var\(\s*--h-font-size-[a-z0-9]+\s*\)`;

const FONT_SIZES = [
  new RegExp(`^${TOKEN}$`),
  /^(inherit|initial|unset|revert|smaller|larger)$/,
  // calc() and clamp() over at least one token: numbers and operators, no literal with a unit and no other var()
  new RegExp(
    String.raw`^(?=[\s\S]*var\()(?:calc|clamp)\((?:${TOKEN}|(?:calc|clamp)\(|[\d.\s+*/(),-])*\)$`,
  ),
];

/**
 * A raw control used as a type selector: at the start of a compound, so `.button`, `#input`, `hx-select`, `::part(button)`
 * and attribute values pass. The first group is the element.
 */
const CONTROL_SELECTOR = new RegExp(
  // skips attribute selectors as a whole
  String.raw`^(?:\[(?:"[^"]*"|'[^']*'|[^\]"'])*\]|[^["'])*?` +
    String.raw`(?<![^\s>+~,(])(?<!::part\()(${Object.keys(HELIX_CONTROLS).join('|')})(?![\w-])`,
  'i',
);

/** Names the Helix primitives that replace the control (`HELIX_CONTROLS` of rules/no-raw-control.mjs). */
function controlMessage(selector) {
  const element = CONTROL_SELECTOR.exec(selector)[1].toLowerCase();
  const { directives, component } = HELIX_CONTROLS[element];
  const primitives = (component ? [component] : directives).map((name) => `\`${name}\``);
  return `Raw \`${element}\` type selector in "${selector}": use ${primitives.join(' or ')} instead of styling the raw control.`;
}

/**
 * The token groups of the controls: `--h-<group>-*`. Every component of projects/tokens that is a control, and the
 * `form-field` roles of the fields (scripts/tests/lint-preset-stylelint.spec.ts compares the list with the tokens).
 */
export const CONTROL_TOKEN_GROUPS = [
  'autocomplete',
  'button',
  'cascadeselect',
  'checkbox',
  'colorpicker',
  'datepicker',
  'floatlabel',
  'form-field',
  'iconfield',
  'iftalabel',
  'inputchips',
  'inputgroup',
  'inputnumber',
  'inputotp',
  'inputtext',
  'knob',
  'listbox',
  'multiselect',
  'password',
  'radiobutton',
  'rating',
  'select',
  'selectbutton',
  'slider',
  'speeddial',
  'splitbutton',
  'textarea',
  'togglebutton',
  'toggleswitch',
  'treeselect',
];

/** A token of a control that sets a background, a border color or a text color, in any state. */
const CONTROL_COLOR = new RegExp(
  `^--h-(?:${CONTROL_TOKEN_GROUPS.join('|')})-(?:[a-z0-9-]+-)?(?:background|color)$`,
);

function controlColorMessage(token) {
  return `"${token}" sets the color of a control, so a fix of Helix does not reach it: leave the color to Helix, set the role of the theme (--h-primary-*, --h-surface-*, --h-content-*, --h-text-*, --h-border-control), or add a \`helixAllow\` entry with a reason.`;
}

/** @type {import('stylelint').Config} */
export default {
  rules: {
    'color-no-hex': true,
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla'],
    'declaration-property-value-allowed-list': { 'font-size': FONT_SIZES },
    // Stylelint has no list rule for type selectors, so a pattern over each selector of a list
    'selector-disallowed-list': [[CONTROL_SELECTOR], { splitList: true, message: controlMessage }],
    // also reports custom properties, so no plugin is needed
    'property-disallowed-list': [[CONTROL_COLOR], { message: controlColorMessage }],
  },
};

/**
 * One allowlist entry as a Stylelint `overrides` entry that turns `rules` off for `files`.
 *
 * @param {{ files: string[], rules: string[], reason: string }} entry
 * @returns {{ files: string[], rules: Record<string, null> }}
 * @throws {Error} without a reason, files or rules.
 */
export function helixAllow({ files, rules, reason } = {}) {
  assertAllowEntry({ files, rules, reason });
  return { files, rules: Object.fromEntries(rules.map((rule) => [rule, null])) };
}
