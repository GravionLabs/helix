import { type BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { accessibleName } from './internal/accessible-name';

/** The filters of {@link HxButtonHarness.with}. */
export interface HxButtonHarnessFilters extends BaseHarnessFilters {
  /** The accessible name of the button: its `aria-label`, else its trimmed text. */
  text?: string | RegExp;
  /** Whether the button is disabled. */
  disabled?: boolean;
}

/**
 * A test harness for `button[hx-button]` and `a[hx-button]`. It reads the DOM only (the text and the `aria-label`,
 * `aria-disabled` and `disabled` attributes), so it imports no component.
 */
export class HxButtonHarness extends ComponentHarness {
  static hostSelector = 'button[hx-button], a[hx-button]';

  /** A predicate for a button with the given filters. */
  static with(options: HxButtonHarnessFilters = {}): HarnessPredicate<HxButtonHarness> {
    return new HarnessPredicate(HxButtonHarness, options)
      .addOption('text', options.text, (harness, text) =>
        HarnessPredicate.stringMatches(harness.getText(), text),
      )
      .addOption(
        'disabled',
        options.disabled,
        async (harness, disabled) => (await harness.isDisabled()) === disabled,
      );
  }

  /** The accessible name of the button: its `aria-label`, else its trimmed text. */
  async getText(): Promise<string> {
    return accessibleName(await this.host());
  }

  /** Whether the element carries `disabled` or `aria-disabled="true"`. */
  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    const [disabled, ariaDisabled] = await Promise.all([
      host.getAttribute('disabled'),
      host.getAttribute('aria-disabled'),
    ]);
    return disabled !== null || ariaDisabled === 'true';
  }

  /** Clicks the button; a disabled button ignores the click. */
  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Focuses the button. */
  async focus(): Promise<void> {
    return (await this.host()).focus();
  }
}
