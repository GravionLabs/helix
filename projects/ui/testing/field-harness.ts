import {
  type BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  type HarnessQuery,
  type TestElement,
} from '@angular/cdk/testing';

/** The filters of {@link HxFieldHarness.with}. */
export interface HxFieldHarnessFilters extends BaseHarnessFilters {
  /** The text of the label, without the required marker. */
  label?: string | RegExp;
}

/**
 * A test harness for `hx-field`. It reads the DOM only (the `hx-field-*` classes and the ARIA attributes the field
 * writes), so it works with every control inside the field and imports no component.
 */
export class HxFieldHarness extends ComponentHarness {
  static hostSelector = 'hx-field';

  /** A predicate for a field with the given filters. */
  static with(options: HxFieldHarnessFilters = {}): HarnessPredicate<HxFieldHarness> {
    return new HarnessPredicate(HxFieldHarness, options).addOption(
      'label',
      options.label,
      (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  private readonly label = this.locatorForOptional('.hx-field-label');
  private readonly requiredMarker = this.locatorForOptional('.hx-field-required');
  private readonly hint = this.locatorForOptional('.hx-field-hint');
  private readonly shownError = this.locatorForOptional('.hx-field-error.hx-field-error-shown');
  private readonly control = this.locatorForOptional('.hx-field-control > *');
  // a `group` field carries the attributes on the control box itself
  private readonly ariaRequired = this.locatorForOptional(
    '.hx-field-control[aria-required="true"], .hx-field-control [aria-required="true"]',
  );
  private readonly ariaInvalid = this.locatorForOptional(
    '.hx-field-control[aria-invalid="true"], .hx-field-control [aria-invalid="true"]',
  );

  /** The text of the label without the required marker; `null` without a label. */
  async getLabel(): Promise<string | null> {
    const label = await this.label();
    return label ? (await label.text({ exclude: '.hx-field-required' })).trim() : null;
  }

  /** The hint text; `null` without a hint. */
  async getHint(): Promise<string | null> {
    const hint = await this.hint();
    return hint ? (await hint.text()).trim() : null;
  }

  /** The error text while the field shows it; `null` while it shows none. */
  async getError(): Promise<string | null> {
    const error = await this.shownError();
    return error ? (await error.text()).trim() || null : null;
  }

  /** Whether the field shows the required marker or the control carries `aria-required="true"`. */
  async isRequired(): Promise<boolean> {
    const [marker, aria] = await Promise.all([this.requiredMarker(), this.ariaRequired()]);
    return !!(marker || aria);
  }

  /** Whether the control carries `aria-invalid="true"`. */
  async isInvalid(): Promise<boolean> {
    return !!(await this.ariaInvalid());
  }

  /** The first element inside the control box; `null` when the field is empty. */
  async getControl(): Promise<TestElement | null> {
    return this.control();
  }

  /** The harness of a control inside the field; throws when there is none. */
  async getHarness<T extends ComponentHarness>(query: HarnessQuery<T>): Promise<T> {
    return (await this.controlLoader()).getHarness(query);
  }

  /** The harness of a control inside the field; `null` when there is none. */
  async getHarnessOrNull<T extends ComponentHarness>(query: HarnessQuery<T>): Promise<T | null> {
    return (await this.controlLoader()).getHarnessOrNull(query);
  }

  /** A loader scoped to `.hx-field-control`, so that only harnesses inside the control box are found. */
  private controlLoader() {
    return this.locatorFactory.harnessLoaderFor('.hx-field-control');
  }
}
