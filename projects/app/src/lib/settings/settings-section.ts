import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ErrorHandler,
  inject,
  Injector,
  input,
  signal,
  type TemplateRef,
} from '@angular/core';
import {
  HxButton,
  HxField,
  HxInput,
  HxInputNumber,
  HxMessage,
  HxSelect,
  HxSelectButton,
  HxShortcutRecorder,
  HxSwitch,
} from '@gravionlabs/helix-ui';
import type {
  HxActionSettingItem,
  HxSettingItem,
  HxSettingsForm,
  HxSettingsSection,
  HxSettingValueItem,
  HxShortcutSettingItem,
} from './settings-model';
import { HxCommandRegistry } from '../commands/command-registry';
import { HxShortcutRegistry } from '../shortcuts/shortcut-registry';

/**
 * One section of a page of `hx-settings-view`, with its item rows and the state of its form. Internal to the
 * view.
 */
@Component({
  selector: 'hx-settings-section',
  imports: [
    HxButton,
    HxField,
    HxInput,
    HxInputNumber,
    HxMessage,
    HxSelect,
    HxSelectButton,
    HxShortcutRecorder,
    HxSwitch,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-section.html',
  styleUrl: './settings-section.css',
})
export class HxSettingsSectionView {
  private readonly errorHandler = inject(ErrorHandler);
  private readonly commands = inject(HxCommandRegistry);
  protected readonly shortcuts = inject(HxShortcutRegistry);

  readonly section = input.required<HxSettingsSection>();
  /** The id for the heading. */
  readonly headingId = input.required<string>();
  /** The ids of the items to highlight. */
  readonly hits = input.required<ReadonlySet<string>>();
  /** Renders every item in place of the rows. */
  readonly itemTemplate = input<TemplateRef<{ $implicit: HxSettingItem }>>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private destroyed = false;

  /** What the last `save` of the form threw. */
  protected readonly failure = signal<string | null>(null);
  /** What `set` threw, by item id; only with a form. */
  private readonly itemFailures = signal<ReadonlyMap<string, { message: string }>>(new Map());
  protected readonly saving = signal(false);
  /** The number of `set` calls of an item that have not finished. */
  private readonly pending = new Map<string, number>();

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  /** The error of a row: what `set` threw, else what the item names. */
  protected errorOf(item: HxSettingItem): string | null {
    return this.itemFailures().get(item.id)?.message || item.error?.() || null;
  }

  /** The reason a row shows, only while its item is disabled. */
  protected reasonOf(item: HxSettingItem): string | null {
    return (item.disabled?.() && item.disabledReason?.()) || null;
  }

  /**
   * The `aria-describedby` of a control the field does not wire; `null` without an error or a reason, so a row
   * without them keeps its attributes.
   */
  protected describes(item: HxSettingItem, field: HxField, reasonId: string): string | null {
    const reason = this.reasonOf(item) ? reasonId : null;
    if (!reason && !this.errorOf(item)) return null;
    return [field.describedBy(), reason].filter(Boolean).join(' ') || null;
  }

  /** A switch shows what `get` returns, also when `set` failed or did not take the value. */
  protected async toggle(item: HxSettingValueItem<boolean>, box: HTMLInputElement): Promise<void> {
    await this.set(item, box.checked);
    if (!this.pending.has(item.id)) box.checked = item.get();
  }

  /** A text that failed stays in the field, so it can be corrected. */
  protected async enter(item: HxSettingValueItem<string>, field: HTMLInputElement): Promise<void> {
    const saved = await this.set(item, field.value);
    if (saved && !this.pending.has(item.id)) field.value = item.get();
  }

  /** The `valueChange` of a select, a select button or a number field. */
  protected async pick<T>(
    item: HxSettingValueItem<T>,
    value: unknown,
    control: { set(value: T): void },
  ): Promise<void> {
    // `null`: an emptied number field. The current value: nothing to save, and the echo of the line below.
    if (value === null || (!this.pending.has(item.id) && Object.is(value, item.get()))) return;
    await this.set(item, value as T);
    if (!this.pending.has(item.id)) control.set(item.get());
  }

  protected async run(item: HxActionSettingItem): Promise<void> {
    try {
      await item.run();
    } catch (error) {
      this.errorHandler.handleError(error);
    }
  }

  /** Whether the command of a `shortcut` item is registered. */
  protected known(item: HxShortcutSettingItem): boolean {
    return this.commands.get(item.commandId) !== undefined;
  }

  /** The titles of the other commands on the binding of the command. */
  protected conflictTitles(item: HxShortcutSettingItem): string {
    return this.shortcuts
      .conflictsOf(item.commandId)
      .map((id) => this.commands.get(id)?.title ?? id)
      .join(', ');
  }

  /** The recorder reports `null` when cleared; the registry stores `''` for no binding. */
  protected record(item: HxShortcutSettingItem, binding: string | null): void {
    // The echo of `[value]` after a registry change is not a recording.
    if ((binding ?? '') === this.shortcuts.bindingOf(item.commandId)) return;
    this.shortcut(() => this.shortcuts.assign(item.commandId, binding ?? ''));
  }

  protected resetShortcut(item: HxShortcutSettingItem): void {
    this.shortcut(() => this.shortcuts.reset(item.commandId));
  }

  private shortcut(change: () => void): void {
    try {
      change();
    } catch (error) {
      this.errorHandler.handleError(error);
    }
  }

  protected async save(form: HxSettingsForm): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.failure.set(null);
    const before = this.itemFailures();
    try {
      await form.save();
      // what `set` threw while `save` ran stays: it is about a later value
      this.itemFailures.update(
        (failures) => new Map([...failures].filter(([id, failed]) => before.get(id) !== failed)),
      );
    } catch (error) {
      this.failure.set(messageOf(error));
      this.focusFirstError();
    } finally {
      this.saving.set(false);
    }
  }

  /** Calls `set` and reports its error; `false` when it failed. */
  private async set<T>(item: HxSettingValueItem<T>, value: T): Promise<boolean> {
    this.pending.set(item.id, (this.pending.get(item.id) ?? 0) + 1);
    try {
      await item.set(value);
      this.setItemFailure(item.id, null);
      return true;
    } catch (error) {
      if (this.section().form) this.setItemFailure(item.id, messageOf(error));
      else this.errorHandler.handleError(error);
      return false;
    } finally {
      const left = this.pending.get(item.id)! - 1;
      if (left) this.pending.set(item.id, left);
      else this.pending.delete(item.id);
    }
  }

  private setItemFailure(id: string, message: string | null): void {
    this.itemFailures.update((failures) => {
      if (message === null && !failures.has(id)) return failures;
      const next = new Map(failures);
      if (message === null) next.delete(id);
      else next.set(id, { message });
      return next;
    });
  }

  /** Focuses the control of the first row with an error, or the row itself when it has none to focus. */
  private focusFirstError(): void {
    // the view can be left while `save` runs
    if (this.destroyed) return;
    afterNextRender(
      () => {
        const row = this.host.nativeElement.querySelector<HTMLElement>('.hx-settings-item-invalid');
        if (!row) return;
        const control =
          row.querySelector<HTMLElement>(
            'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [role="combobox"]:not([disabled])',
          ) ??
          row.querySelector<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (control) {
          control.focus();
          return;
        }
        row.tabIndex = -1;
        row.focus();
      },
      { injector: this.injector },
    );
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message || String(error) : String(error);
}
