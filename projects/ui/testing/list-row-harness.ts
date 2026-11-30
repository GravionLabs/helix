import { type BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** The filters of {@link HxListRowHarness.with}. */
export interface HxListRowHarnessFilters extends BaseHarnessFilters {
  /** The accessible name of the row: its `aria-label`, else its trimmed text. */
  text?: string | RegExp;
  /** Whether the row is selected. */
  selected?: boolean;
}

/**
 * A test harness for one row of an `hx-list` (`button[hx-list-row]` or `a[hx-list-row]`). It reads the DOM only
 * (the native element and its ARIA attributes) and imports no component.
 */
export class HxListRowHarness extends ComponentHarness {
  static hostSelector = 'button[hx-list-row], a[hx-list-row]';

  /** A predicate for a row with the given filters. */
  static with(options: HxListRowHarnessFilters = {}): HarnessPredicate<HxListRowHarness> {
    return new HarnessPredicate(HxListRowHarness, options)
      .addOption('text', options.text, (harness, text) =>
        HarnessPredicate.stringMatches(harness.getText(), text),
      )
      .addOption(
        'selected',
        options.selected,
        async (harness, selected) => (await harness.isSelected()) === selected,
      );
  }

  /** The accessible name of the row: its `aria-label`, else its trimmed text (label and meta). */
  async getText(): Promise<string> {
    const host = await this.host();
    return ((await host.getAttribute('aria-label')) ?? (await host.text())).trim();
  }

  /**
   * Whether the row carries `aria-selected="true"` (in a listbox) or `aria-pressed="true"` (a button in a list).
   * A selected link in a list carries neither and reads as not selected.
   */
  async isSelected(): Promise<boolean> {
    const host = await this.host();
    const state =
      (await host.getAttribute('aria-selected')) ?? (await host.getAttribute('aria-pressed'));
    return state === 'true';
  }

  /** Whether the row is disabled: a disabled button (also by a `<fieldset>`) or `aria-disabled="true"`. */
  async isDisabled(): Promise<boolean> {
    return (await this.host()).matchesSelector(':disabled, [aria-disabled="true"]');
  }

  /** Clicks the row; a disabled button emits no click, an `aria-disabled` row does. */
  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Focuses the row. */
  async focus(): Promise<void> {
    return (await this.host()).focus();
  }
}
