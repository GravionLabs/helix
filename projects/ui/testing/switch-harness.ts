import { HarnessPredicate } from '@angular/cdk/testing';
import {
  CheckableHarness,
  type CheckableHarnessFilters,
  withCheckableFilters,
} from './internal/checkable-harness';

/** The filters of {@link HxSwitchHarness.with}. */
export interface HxSwitchHarnessFilters extends CheckableHarnessFilters {
  /** The accessible name: the `aria-label`, else the text of `label[for=<id>]` or of a wrapping `<label>`. */
  label?: string | RegExp;
  /** Whether the switch is on. */
  checked?: boolean;
  /** Whether the switch is disabled. */
  disabled?: boolean;
}

/**
 * A test harness for `input[hx-switch]`. It reads the DOM only (the native input, its ARIA attributes and its
 * labels) and imports no component.
 */
export class HxSwitchHarness extends CheckableHarness {
  static hostSelector = 'input[hx-switch]';

  /** A predicate for a switch with the given filters. */
  static with(options: HxSwitchHarnessFilters = {}): HarnessPredicate<HxSwitchHarness> {
    return withCheckableFilters(new HarnessPredicate(HxSwitchHarness, options), options);
  }
}
