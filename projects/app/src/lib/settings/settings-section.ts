import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ErrorHandler,
  inject,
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
  HxSwitch,
} from '@gravionlabs/helix-ui';
import type {
  HxActionSettingItem,
  HxSettingItem,
  HxSettingsForm,
  HxSettingsSection,
  HxSettingValueItem,
} from './settings-model';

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
    HxSwitch,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-section.html',
  styleUrl: './settings-section.css',
})
export class HxSettingsSectionView {
  private readonly errorHandler = inject(ErrorHandler);

  readonly section = input.required<HxSettingsSection>();
  /** The id for the heading. */
  readonly headingId = input.required<string>();
  /** The ids of the items to highlight. */
  readonly hits = input.required<ReadonlySet<string>>();
  /** Renders every item in place of the rows. */
  readonly itemTemplate = input<TemplateRef<{ $implicit: HxSettingItem }>>();

  /** The last error of the form, with the item that caused it (`null`: the save). */
  protected readonly failure = signal<{ source: string | null; message: string } | null>(null);
  protected readonly saving = signal(false);
  /** The number of `set` calls of an item that have not finished. */
  private readonly pending = new Map<string, number>();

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

  protected async save(form: HxSettingsForm): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.failure.set(null);
    try {
      await form.save();
    } catch (error) {
      this.fail(null, error);
    } finally {
      this.saving.set(false);
    }
  }

  /** Calls `set` and reports its error; `false` when it failed. */
  private async set<T>(item: HxSettingValueItem<T>, value: T): Promise<boolean> {
    this.pending.set(item.id, (this.pending.get(item.id) ?? 0) + 1);
    try {
      await item.set(value);
      if (this.failure()?.source === item.id) this.failure.set(null);
      return true;
    } catch (error) {
      if (this.section().form) this.fail(item.id, error);
      else this.errorHandler.handleError(error);
      return false;
    } finally {
      const left = this.pending.get(item.id)! - 1;
      if (left) this.pending.set(item.id, left);
      else this.pending.delete(item.id);
    }
  }

  private fail(source: string | null, error: unknown): void {
    this.failure.set({ source, message: error instanceof Error ? error.message : String(error) });
  }
}
