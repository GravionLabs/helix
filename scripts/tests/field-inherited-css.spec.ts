import { describe, expect, it } from 'vitest';
import { componentStyles } from '../build-ui-css.mjs';

// A checkbox, radio or switch with an inherited value (#1788): source and reset beside the label, on the next line
// when there is no room there, so that neither leaves a narrow field or one with a long label.
const { css } = (componentStyles() as { name: string; css: string }[]).find(
  (style) => style.name === 'field',
)!;

const HOST =
  '.hx-field:not(.hx-field-group):has(> .hx-field-control > :is(.hx-checkbox, .hx-radio, .hx-switch)).hx-field-has-inherited';

/** The declarations of the rule with exactly this selector. */
function rule(selector: string): string {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  const found = flat
    .split('}')
    .map((block) => block.split('{'))
    .find((parts) => parts.at(-2)?.trim() === selector);
  return found?.at(-1)?.trim() ?? '';
}

describe('the inherited value of a checkbox field', () => {
  it('stands in a row that wraps', () => {
    expect(rule(HOST)).toContain('display: flex;');
    expect(rule(HOST)).toContain('flex-wrap: wrap;');
  });

  it('keeps the control first and a long label beside it', () => {
    expect(rule(`${HOST} > .hx-field-control`)).toContain('order: -1;');
    expect(rule(`${HOST} > .hx-field-label`)).toContain(
      'max-width: calc(100% - var(--h-toggleswitch-width, 2.5rem) - var(--h-space-2));',
    );
  });

  it('can shrink to the width of the field, with hint and error on lines of their own', () => {
    expect(rule(`${HOST} > .hx-field-inherited`)).toContain('min-width: 0;');
    expect(rule(`${HOST} > :is(.hx-field-hint, .hx-field-error)`)).toContain('flex-basis: 100%;');
  });
});
