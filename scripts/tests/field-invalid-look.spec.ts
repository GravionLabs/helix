import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const STYLES = join(import.meta.dirname, '../../projects/ui/styles');

/** The stylesheets of the controls an `hx-field` holds. */
const FIELD_CONTROLS = [
  'auto-complete',
  'checkbox',
  'chips-input',
  'date-picker',
  'date-time-picker',
  'input',
  'input-number',
  'multi-select',
  'password',
  'radio',
  'select',
  'select-button',
  'slider',
  'switch',
  'time-picker',
];

describe('the invalid look of a field control before the first submit of an hxForm', () => {
  it.each(FIELD_CONTROLS)('%s: no rule from the Angular classes applies', (name) => {
    const css = readFileSync(join(STYLES, `${name}.scss`), 'utf8');
    const all = css.match(/\.ng-invalid\.ng-touched/g) ?? [];
    const excluded =
      css.match(/\.ng-invalid\.ng-touched:not\(:where\(\.hx-field-unsubmitted \*\)\)/g) ?? [];

    expect(all.length).toBeGreaterThan(0);
    expect(excluded).toHaveLength(all.length);
  });
});
