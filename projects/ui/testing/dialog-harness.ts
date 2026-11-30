import {
  type BaseHarnessFilters,
  ContentContainerComponentHarness,
  HarnessPredicate,
} from '@angular/cdk/testing';

/** The filters of {@link HxDialogHarness.with}. */
export interface HxDialogHarnessFilters extends BaseHarnessFilters {
  /** The text of the header. */
  title?: string | RegExp;
}

/**
 * A test harness for an open dialog (`hx-dialog-frame`, the box of `hx-dialog` and of the dialogs of
 * `HxDialogService`). It reads the DOM only (the `hx-dialog-*` classes) and imports no component. A dialog lives in
 * the CDK overlay container, so load it with `TestbedHarnessEnvironment.documentRootLoader(fixture)`.
 * `getHarness` and `getAllHarnesses` find the harnesses inside the dialog.
 */
export class HxDialogHarness extends ContentContainerComponentHarness {
  static hostSelector = 'hx-dialog-frame';

  /** A predicate for a dialog with the given filters. */
  static with(options: HxDialogHarnessFilters = {}): HarnessPredicate<HxDialogHarness> {
    return new HarnessPredicate(HxDialogHarness, options).addOption(
      'title',
      options.title,
      (harness, title) => HarnessPredicate.stringMatches(harness.getTitle(), title),
    );
  }

  private readonly title = this.locatorFor('.hx-dialog-title');
  private readonly content = this.locatorFor('.hx-dialog-content');
  private readonly closeButton = this.locatorForOptional('.hx-dialog-close');

  /** The text of the title; `null` when it is empty. */
  async getTitle(): Promise<string | null> {
    return (await (await this.title()).text()).trim() || null;
  }

  /** The text of the content, without the title and the footer. */
  async getContentText(): Promise<string> {
    return (await (await this.content()).text()).trim();
  }

  /** Whether the dialog shows a close button. */
  async isClosable(): Promise<boolean> {
    return !!(await this.closeButton());
  }

  /** Clicks the close button; throws when the dialog shows none. A `canClose` guard may keep the dialog open. */
  async close(): Promise<void> {
    const button = await this.closeButton();
    if (!button) throw new Error('HxDialogHarness: the dialog shows no close button');
    await button.click();
  }
}
