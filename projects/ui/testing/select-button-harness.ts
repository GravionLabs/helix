import {
  type BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  type TestElement,
} from '@angular/cdk/testing';
import { accessibleName } from './internal/accessible-name';

/** The filters of {@link HxSelectButtonHarness.with}. */
export interface HxSelectButtonHarnessFilters extends BaseHarnessFilters {
  /** The `aria-label` of the group. */
  label?: string | RegExp;
}

/**
 * A test harness for `hx-select-button`. It reads the DOM only (the group, its option buttons with `aria-pressed`
 * and the `hx-select-button-disabled` class), so it imports no component. An option is named by its accessible
 * name: its `aria-label`, else its trimmed text, so icon-only options are found as well.
 */
export class HxSelectButtonHarness extends ComponentHarness {
  static hostSelector = 'hx-select-button';

  /** A predicate for a select button with the given filters. */
  static with(options: HxSelectButtonHarnessFilters = {}): HarnessPredicate<HxSelectButtonHarness> {
    return new HarnessPredicate(HxSelectButtonHarness, options).addOption(
      'label',
      options.label,
      async (harness, label) => HarnessPredicate.stringMatches(await harness.groupLabel(), label),
    );
  }

  private readonly options = this.locatorForAll('button[aria-pressed]');

  /** The accessible names of the options, in their order. */
  async getOptions(): Promise<string[]> {
    return Promise.all((await this.options()).map(accessibleName));
  }

  /** The accessible names of the options with `aria-pressed="true"`, in their order. */
  async getSelected(): Promise<string[]> {
    const names = await Promise.all(
      (await this.options()).map(async (option) =>
        (await option.getAttribute('aria-pressed')) === 'true' ? accessibleName(option) : null,
      ),
    );
    return names.filter((name) => name !== null);
  }

  /**
   * Clicks the first option with the name. With `multiple` that toggles the option; with a single choice, a click on
   * the selected option clears it unless `allowEmpty` is off. Throws when there is no such option or it is disabled.
   */
  async select(name: string | RegExp): Promise<void> {
    const option = await this.option(name);
    if (await option.getProperty<boolean>('disabled')) {
      throw new Error(`HxSelectButtonHarness: the option ${String(name)} is disabled`);
    }
    await option.click();
  }

  /** Whether the first option with the name is disabled; throws when there is no such option. */
  async isOptionDisabled(name: string | RegExp): Promise<boolean> {
    return (await this.option(name)).getProperty<boolean>('disabled');
  }

  /** Whether the whole control is disabled (`hx-select-button-disabled`). */
  async isDisabled(): Promise<boolean> {
    return (await this.host()).hasClass('hx-select-button-disabled');
  }

  private async groupLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** The first option button with the accessible name; throws when there is none. */
  private async option(name: string | RegExp): Promise<TestElement> {
    for (const option of await this.options()) {
      if (await HarnessPredicate.stringMatches(accessibleName(option), name)) return option;
    }
    throw new Error(`HxSelectButtonHarness: no option matches ${String(name)}`);
  }
}
