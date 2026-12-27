import {
  type BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  TestKey,
} from '@angular/cdk/testing';

/** The filters of {@link HxChipsInputHarness.with}. */
export interface HxChipsInputHarnessFilters extends BaseHarnessFilters {
  /** The accessible name of the text field: its `aria-label`, else the text of the `<label for>` of its id. */
  label?: string | RegExp;
}

/**
 * A test harness for `hx-chips-input`. It reads the DOM only (the text field, its ARIA attributes and the
 * `hx-chips-input-*` classes), so it imports no component. The suggestions are found in the CDK overlay by the
 * `aria-controls` id of the text field.
 */
export class HxChipsInputHarness extends ComponentHarness {
  static hostSelector = 'hx-chips-input';

  /** A predicate for a chips input with the given filters. */
  static with(options: HxChipsInputHarnessFilters = {}): HarnessPredicate<HxChipsInputHarness> {
    return new HarnessPredicate(HxChipsInputHarness, options).addOption(
      'label',
      options.label,
      (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  private readonly field = this.locatorFor('.hx-chips-input-field');
  private readonly entryTexts = this.locatorForAll('.hx-chips-input-text');
  private readonly removeButtons = this.locatorForAll('.hx-chip-remove');
  private readonly announcement = this.locatorFor('.hx-chips-input-status');
  private readonly root = this.documentRootLocatorFactory();

  /**
   * The accessible name of the text field: its `aria-label`, else the text of the `<label for>` of its id (without
   * the required marker of an `hx-field`); `null` without either.
   */
  async getLabel(): Promise<string | null> {
    const field = await this.field();
    const ariaLabel = await field.getAttribute('aria-label');
    if (ariaLabel !== null) return ariaLabel.trim();
    const id = await field.getAttribute('id');
    if (!id) return null;
    const label = await this.root.locatorForOptional(`label[for="${id}"]`)();
    return label ? (await label.text({ exclude: '.hx-field-required' })).trim() : null;
  }

  /** The entries, in their order. */
  async getEntries(): Promise<string[]> {
    return Promise.all((await this.entryTexts()).map(async (e) => (await e.text()).trim()));
  }

  /** Types the text and presses Enter. */
  async add(text: string): Promise<void> {
    await this.type(text);
    await (await this.field()).sendKeys(TestKey.ENTER);
  }

  /** Replaces the text of the field; a comma in it adds what stands before it. */
  async type(text: string): Promise<void> {
    const field = await this.field();
    await field.clear();
    if (text) await field.sendKeys(text);
  }

  /** The text in the field that is no entry yet. */
  async getText(): Promise<string> {
    return (await this.field()).getProperty<string>('value');
  }

  /** Presses the remove button of the entry; throws when there is no such entry or it cannot be removed. */
  async remove(text: string | RegExp): Promise<void> {
    const entries = await this.getEntries();
    for (const [index, entry] of entries.entries()) {
      if (!(await HarnessPredicate.stringMatches(entry, text))) continue;
      const button = (await this.removeButtons())[index];
      if (!button || (await button.getProperty<boolean>('disabled'))) {
        throw new Error(`HxChipsInputHarness: the entry ${String(text)} cannot be removed`);
      }
      return button.click();
    }
    throw new Error(`HxChipsInputHarness: no entry matches ${String(text)}`);
  }

  /** What the live region says about the last change. */
  async getAnnouncement(): Promise<string> {
    return (await (await this.announcement()).text()).trim();
  }

  /** The texts of the open suggestions; none while they are closed. */
  async getSuggestions(): Promise<string[]> {
    return Promise.all((await this.suggestionOptions()).map(async (o) => (await o.text()).trim()));
  }

  /** Clicks the open suggestion with the text; throws when there is none. */
  async selectSuggestion(text: string | RegExp): Promise<void> {
    for (const option of await this.suggestionOptions()) {
      if (await HarnessPredicate.stringMatches((await option.text()).trim(), text)) {
        return option.click();
      }
    }
    throw new Error(`HxChipsInputHarness: no suggestion matches ${String(text)}`);
  }

  async isDisabled(): Promise<boolean> {
    return (await this.field()).getProperty<boolean>('disabled');
  }

  async isReadonly(): Promise<boolean> {
    return (await this.field()).getProperty<boolean>('readOnly');
  }

  /** Whether the text field carries `aria-invalid="true"`. */
  async isInvalid(): Promise<boolean> {
    return (await (await this.field()).getAttribute('aria-invalid')) === 'true';
  }

  /** Whether the text field carries `aria-required="true"` (set by a surrounding `hx-field`). */
  async isRequired(): Promise<boolean> {
    return (await (await this.field()).getAttribute('aria-required')) === 'true';
  }

  /** Focuses the text field. */
  async focus(): Promise<void> {
    return (await this.field()).focus();
  }

  /** Blurs the text field, which adds its text. */
  async blur(): Promise<void> {
    return (await this.field()).blur();
  }

  private async suggestionOptions() {
    const panelId = await (await this.field()).getAttribute('aria-controls');
    return panelId ? this.root.locatorForAll(`[id="${panelId}"] .hx-chips-input-option`)() : [];
  }
}
