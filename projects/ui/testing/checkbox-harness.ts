import { HarnessPredicate } from '@angular/cdk/testing';
import {
  CheckableHarness,
  type CheckableHarnessFilters,
  withCheckableFilters,
} from './internal/checkable-harness';

/** The filters of {@link HxCheckboxHarness.with}. */
export interface HxCheckboxHarnessFilters extends CheckableHarnessFilters {
  /** The accessible name: the `aria-label`, else the text of `label[for=<id>]` or of a wrapping `<label>`. */
  label?: string | RegExp;
  /** Whether the checkbox is checked. */
  checked?: boolean;
  /** Whether the checkbox is disabled. */
  disabled?: boolean;
}

/**
 * A test harness for `input[hx-checkbox]`. It reads the DOM only (the native input, its ARIA attributes and its
 * labels) and imports no component.
 */
export class HxCheckboxHarness extends CheckableHarness {
  static hostSelector = 'input[hx-checkbox]';

  /** A predicate for a checkbox with the given filters. */
  static with(options: HxCheckboxHarnessFilters = {}): HarnessPredicate<HxCheckboxHarness> {
    return withCheckableFilters(new HarnessPredicate(HxCheckboxHarness, options), options);
  }

  /** Whether the checkbox is indeterminate (the `indeterminate` property). */
  async isIndeterminate(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('indeterminate');
  }
}
