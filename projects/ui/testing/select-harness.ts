import {
  type BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  TestKey,
} from '@angular/cdk/testing';

/** The filters of {@link HxSelectOptionHarness.with}. */
export interface HxSelectOptionHarnessFilters extends BaseHarnessFilters {
  /** The text of the option. */
  text?: string | RegExp;
}

/**
 * A test harness for one option in the panel of an `hx-select`. Get it with {@link HxSelectHarness.getOptions}:
 * the panel lives in a CDK overlay, so a loader of the component under test does not find it.
 */
export class HxSelectOptionHarness extends ComponentHarness {
  static hostSelector = '.hx-select-option';

  /** A predicate for an option with the given filters. */
  static with(options: HxSelectOptionHarnessFilters = {}): HarnessPredicate<HxSelectOptionHarness> {
    return new HarnessPredicate(HxSelectOptionHarness, options).addOption(
      'text',
      options.text,
      (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text),
    );
  }

  /** The text of the option. */
  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  /** Whether the option carries `aria-selected="true"`. */
  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  /** Whether the option carries `aria-disabled="true"`. */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  /** Clicks the option; a disabled option is not selected by it. */
  async click(): Promise<void> {
    return (await this.host()).click();
  }
}

/** The filters of {@link HxSelectHarness.with}. */
export interface HxSelectHarnessFilters extends BaseHarnessFilters {
  /** The accessible name of the combobox: its `aria-label`, else the text of the `<label for>` of its id. */
  label?: string | RegExp;
  /** The shown placeholder; a select with a selected value shows none. */
  placeholder?: string | RegExp;
}

/**
 * A test harness for `hx-select`. It reads the DOM only (the `combobox` trigger, its ARIA attributes and the
 * `hx-select-*` classes) and finds the panel in the CDK overlay by the `aria-controls` id of the trigger, so
 * several selects in one test do not mix.
 */
export class HxSelectHarness extends ComponentHarness {
  static hostSelector = 'hx-select';

  /** A predicate for a select with the given filters. */
  static with(options: HxSelectHarnessFilters = {}): HarnessPredicate<HxSelectHarness> {
    return new HarnessPredicate(HxSelectHarness, options)
      .addOption('label', options.label, (harness, label) =>
        HarnessPredicate.stringMatches(harness.getLabel(), label),
      )
      .addOption('placeholder', options.placeholder, (harness, placeholder) =>
        HarnessPredicate.stringMatches(harness.getPlaceholder(), placeholder),
      );
  }

  private readonly trigger = this.locatorFor('[role="combobox"]');
  private readonly valueLabel = this.locatorFor('.hx-select-label');
  private readonly clearButton = this.locatorForOptional('.hx-select-clear');
  private readonly root = this.documentRootLocatorFactory();

  /**
   * The accessible name of the combobox: its `aria-label`, else the text of the `<label for>` of its id (without
   * the required marker of an `hx-field`); `null` without either.
   */
  async getLabel(): Promise<string | null> {
    const trigger = await this.trigger();
    const ariaLabel = await trigger.getAttribute('aria-label');
    if (ariaLabel !== null) return ariaLabel.trim();
    const id = await trigger.getAttribute('id');
    if (!id) return null;
    const label = await this.root.locatorForOptional(`label[for="${id}"]`)();
    return label ? (await label.text({ exclude: '.hx-field-required' })).trim() : null;
  }

  /** Opens the panel; does nothing when it is open or the select is disabled. */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.trigger()).click();
  }

  /** Closes the panel with Escape on the trigger; does nothing when it is closed. */
  async close(): Promise<void> {
    if (await this.isOpen()) await (await this.trigger()).sendKeys(TestKey.ESCAPE);
  }

  /** Whether the panel is open (`aria-expanded` of the trigger). */
  async isOpen(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-expanded')) === 'true';
  }

  /** The shown text of the selected option; `''` while the placeholder is shown. */
  async getValueText(): Promise<string> {
    return (await this.showsPlaceholder()) ? '' : this.labelText();
  }

  /** The placeholder while it is shown; `''` once a value is selected. */
  async getPlaceholder(): Promise<string> {
    return (await this.showsPlaceholder()) ? this.labelText() : '';
  }

  /**
   * The options in the panel, in their order; opens the panel first when it is closed and leaves it open. A
   * disabled select does not open and has none.
   */
  async getOptions(
    filter: Pick<HxSelectOptionHarnessFilters, 'text'> = {},
  ): Promise<HxSelectOptionHarness[]> {
    const panelId = await this.openPanel();
    if (!panelId) return [];
    return this.root.locatorForAll(
      HxSelectOptionHarness.with({ ...filter, ancestor: `[id="${panelId}"]` }),
    )();
  }

  /** Opens the panel and clicks the first option with the text; throws when there is none or it is disabled. */
  async selectOption(text: string | RegExp): Promise<void> {
    const [option] = await this.getOptions({ text });
    if (!option) throw new Error(`HxSelectHarness: no option matches ${String(text)}`);
    if (await option.isDisabled()) {
      throw new Error(`HxSelectHarness: the option ${String(text)} is disabled`);
    }
    await option.click();
  }

  /**
   * Opens the panel and replaces the text of the search field with the query; throws when the select has no
   * `filter` or is disabled.
   */
  async filter(query: string): Promise<void> {
    const panelId = await this.openPanel();
    const field = panelId
      ? await this.root.locatorForOptional(`.hx-select-filter[aria-controls="${panelId}"]`)()
      : null;
    if (!field) throw new Error('HxSelectHarness: the select shows no filter field');
    await field.clear();
    if (query) await field.sendKeys(query);
  }

  /** Clicks the clear button; does nothing when the select shows none. */
  async clear(): Promise<void> {
    await (await this.clearButton())?.click();
  }

  /** Whether the trigger is disabled. */
  async isDisabled(): Promise<boolean> {
    return (await this.trigger()).getProperty<boolean>('disabled');
  }

  /** Whether the trigger carries `aria-invalid="true"`. */
  async isInvalid(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-invalid')) === 'true';
  }

  /** Whether the trigger carries `aria-required="true"` (set by a surrounding `hx-field`). */
  async isRequired(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-required')) === 'true';
  }

  /** Focuses the trigger. */
  async focus(): Promise<void> {
    return (await this.trigger()).focus();
  }

  /** Blurs the trigger. */
  async blur(): Promise<void> {
    return (await this.trigger()).blur();
  }

  /** Opens the panel and returns the id of its list; `null` when it does not open. */
  private async openPanel(): Promise<string | null> {
    await this.open();
    return (await this.trigger()).getAttribute('aria-controls');
  }

  private async showsPlaceholder(): Promise<boolean> {
    return (await this.valueLabel()).hasClass('hx-select-placeholder');
  }

  private async labelText(): Promise<string> {
    return (await (await this.valueLabel()).text()).trim();
  }
}
