import { type BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { HxListRowHarness, type HxListRowHarnessFilters } from './list-row-harness';

/** The filters of {@link HxListHarness.with}. */
export interface HxListHarnessFilters extends BaseHarnessFilters {
  /** The `aria-label` of the list. */
  label?: string | RegExp;
}

/**
 * A test harness for `hx-list`. It reads the DOM only (the `role` and `aria-label` of the list and its rows) and
 * imports no component.
 */
export class HxListHarness extends ComponentHarness {
  static hostSelector = 'hx-list';

  /** A predicate for a list with the given filters. */
  static with(options: HxListHarnessFilters = {}): HarnessPredicate<HxListHarness> {
    return new HarnessPredicate(HxListHarness, options).addOption(
      'label',
      options.label,
      async (harness, label) => {
        const ariaLabel = await (await harness.host()).getAttribute('aria-label');
        return HarnessPredicate.stringMatches(ariaLabel?.trim() ?? null, label);
      },
    );
  }

  /** The `role` of the list: `group` (an `hx-list` with `role="list"`, the default) or `listbox`. */
  async getRole(): Promise<'group' | 'listbox'> {
    const role = await (await this.host()).getAttribute('role');
    return role === 'listbox' ? 'listbox' : 'group';
  }

  /** The rows inside the list, in their order, also those of a nested list and hidden ones. */
  async getRows(filter: HxListRowHarnessFilters = {}): Promise<HxListRowHarness[]> {
    return this.locatorForAll(HxListRowHarness.with(filter))();
  }

  /** The rows that {@link HxListRowHarness.isSelected} reads as selected. */
  async getSelectedRows(): Promise<HxListRowHarness[]> {
    return this.getRows({ selected: true });
  }
}
