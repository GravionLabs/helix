import { type BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** The severities of an `hx-message`, as its `hx-message-<severity>` classes name them. */
const SEVERITIES = ['success', 'info', 'warn', 'error', 'secondary', 'contrast'] as const;

/** A severity of an `hx-message`. */
export type HxMessageHarnessSeverity = (typeof SEVERITIES)[number];

/** The filters of {@link HxMessageHarness.with}. */
export interface HxMessageHarnessFilters extends BaseHarnessFilters {
  /** The severity of the message. */
  severity?: HxMessageHarnessSeverity;
  /** The text of the message. */
  text?: string | RegExp;
}

/**
 * A test harness for `hx-message`. It reads the DOM only (the `hx-message-*` classes and the `role`) and imports no
 * component. A closed message stays in the DOM with the `hidden` attribute.
 */
export class HxMessageHarness extends ComponentHarness {
  static hostSelector = 'hx-message';

  /** A predicate for a message with the given filters. */
  static with(options: HxMessageHarnessFilters = {}): HarnessPredicate<HxMessageHarness> {
    return new HarnessPredicate(HxMessageHarness, options)
      .addOption(
        'severity',
        options.severity,
        async (harness, severity) => (await harness.getSeverity()) === severity,
      )
      .addOption('text', options.text, (harness, text) =>
        HarnessPredicate.stringMatches(harness.getText(), text),
      );
  }

  private readonly text = this.locatorFor('.hx-message-text');
  private readonly closeButton = this.locatorForOptional('.hx-message-close');

  /** The severity, from the `hx-message-<severity>` class of the host. */
  async getSeverity(): Promise<HxMessageHarnessSeverity> {
    const host = await this.host();
    for (const severity of SEVERITIES) {
      if (await host.hasClass(`hx-message-${severity}`)) return severity;
    }
    throw new Error('HxMessageHarness: the message has no severity class');
  }

  /** The text of the message, without the close button. */
  async getText(): Promise<string> {
    return (await (await this.text()).text()).trim();
  }

  /** The live region role: `alert` for `error`, else `status`. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  /** Whether the message shows a close button. */
  async isClosable(): Promise<boolean> {
    return !!(await this.closeButton());
  }

  /** Clicks the close button; throws when the message shows none. */
  async close(): Promise<void> {
    const button = await this.closeButton();
    if (!button) throw new Error('HxMessageHarness: the message shows no close button');
    await button.click();
  }
}
