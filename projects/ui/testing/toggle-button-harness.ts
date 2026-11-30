import { type BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { accessibleName } from './internal/accessible-name';

/** The filters of {@link HxToggleButtonHarness.with}. */
export interface HxToggleButtonHarnessFilters extends BaseHarnessFilters {
  /** The accessible name of the inner button: its `aria-label`, else its trimmed text. */
  label?: string | RegExp;
}

/**
 * A test harness for `hx-toggle-button`. It reads the DOM only (the inner button with `aria-pressed`), so it
 * imports no component.
 */
export class HxToggleButtonHarness extends ComponentHarness {
  static hostSelector = 'hx-toggle-button';

  /** A predicate for a toggle button with the given filters. */
  static with(options: HxToggleButtonHarnessFilters = {}): HarnessPredicate<HxToggleButtonHarness> {
    return new HarnessPredicate(HxToggleButtonHarness, options).addOption(
      'label',
      options.label,
      (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  private readonly button = this.locatorFor('button[aria-pressed]');

  /** The accessible name of the inner button: its `aria-label`, else its trimmed text. */
  async getLabel(): Promise<string> {
    return accessibleName(await this.button());
  }

  /** Whether the button carries `aria-pressed="true"`. */
  async isPressed(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-pressed')) === 'true';
  }

  /** Clicks the button; a disabled button ignores the click. */
  async toggle(): Promise<void> {
    return (await this.button()).click();
  }

  /** Whether the inner button is disabled. */
  async isDisabled(): Promise<boolean> {
    return (await this.button()).getProperty<boolean>('disabled');
  }
}
