import {
  type BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  type TestElement,
} from '@angular/cdk/testing';

/** The filters shared by the harnesses of a native checkbox input. */
export interface CheckableHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
  checked?: boolean;
  disabled?: boolean;
}

/** The part of a DOM `<label>` that the name of a wrapping label is read from. */
interface LabelNode {
  cloneNode(deep: true): LabelNode;
  querySelectorAll(selector: string): Iterable<{ remove(): void }>;
  textContent: string | null;
}

/** Adds the `label`, `checked` and `disabled` filters to a predicate. */
export function withCheckableFilters<T extends CheckableHarness>(
  predicate: HarnessPredicate<T>,
  options: CheckableHarnessFilters,
): HarnessPredicate<T> {
  return predicate
    .addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    )
    .addOption(
      'checked',
      options.checked,
      async (harness, checked) => (await harness.isChecked()) === checked,
    )
    .addOption(
      'disabled',
      options.disabled,
      async (harness, disabled) => (await harness.isDisabled()) === disabled,
    );
}

/** The base of the harnesses whose host is a native checkbox input. Not part of the public API. */
export abstract class CheckableHarness extends ComponentHarness {
  private readonly root = this.documentRootLocatorFactory();

  /**
   * The accessible name: the `aria-label`, else the text of the `<label for>` of the id, else the text of a
   * wrapping `<label>` (both without the required marker of an `hx-field`); `null` without any of them.
   */
  async getLabel(): Promise<string | null> {
    const host = await this.host();
    const ariaLabel = await host.getAttribute('aria-label');
    if (ariaLabel?.trim()) return ariaLabel.trim();
    return (await this.labelForText(host)) ?? (await this.wrappingLabelText(host));
  }

  /** Whether the input is checked. */
  async isChecked(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('checked');
  }

  /** Whether the input is disabled, by itself or by a disabled `<fieldset>`. */
  async isDisabled(): Promise<boolean> {
    return (await this.host()).matchesSelector(':disabled');
  }

  /** Whether the input has `required` or `aria-required="true"` (set by a surrounding `hx-field`). */
  async isRequired(): Promise<boolean> {
    return (await this.host()).matchesSelector(':required, [aria-required="true"]');
  }

  /** Whether the input carries `aria-invalid="true"`. */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  /** Clicks the input; nothing happens when it is disabled. */
  async toggle(): Promise<void> {
    // a synthetic click would still toggle a disabled input, unlike a click of a user
    if (!(await this.isDisabled())) await (await this.host()).click();
  }

  /** Clicks the input unless it is checked already. */
  async check(): Promise<void> {
    if (!(await this.isChecked())) await this.toggle();
  }

  /** Clicks the input if it is checked. */
  async uncheck(): Promise<void> {
    if (await this.isChecked()) await this.toggle();
  }

  /** Focuses the input. */
  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  /** Blurs the input. */
  async blur(): Promise<void> {
    return (await this.host()).blur();
  }

  private async labelForText(host: TestElement): Promise<string | null> {
    const id = await host.getAttribute('id');
    if (!id) return null;
    const label = await this.root.locatorForOptional(`label[for="${id}"]`)();
    return label ? (await label.text({ exclude: '.hx-field-required' })).trim() : null;
  }

  /**
   * A `TestElement` has no way to its ancestors, so this reads the `labels` of the input. Environments that
   * cannot return DOM nodes from `getProperty` find no wrapping label.
   */
  private async wrappingLabelText(host: TestElement): Promise<string | null> {
    const labels = await host.getProperty<ArrayLike<LabelNode> | null>('labels');
    const label = labels?.[0];
    if (typeof label?.cloneNode !== 'function') return null;
    const copy = label.cloneNode(true);
    for (const marker of copy.querySelectorAll('.hx-field-required')) marker.remove();
    return (copy.textContent ?? '').trim();
  }
}
