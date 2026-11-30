import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { FormValueControl } from '@angular/forms/signals';
import { HX_FIELD } from '../internal/field/context';
import { type Accessor, type HxOption, resolveOptions } from '../internal/options';
import { HxTooltip } from '../tooltip/tooltip';

export type HxSelectButtonSize = 'small' | 'medium' | 'large';

export interface HxSelectButtonOptionContext {
  /** The entry of `options` as the app passed it. */
  $implicit: unknown;
  label: string;
  value: unknown;
  checked: boolean;
}

/**
 * Replaces the content of every option:
 * `<ng-template hxSelectButtonOption let-option>…</ng-template>`.
 */
@Directive({ selector: 'ng-template[hxSelectButtonOption]' })
export class HxSelectButtonOption {
  readonly template = inject<TemplateRef<HxSelectButtonOptionContext>>(TemplateRef);
}

/**
 * A choice among a few options shown as a joined group of toggle buttons. Single choice by default,
 * `multiple` for a list of values. The buttons are native buttons with `aria-pressed`.
 *
 * ```html
 * <hx-select-button [options]="['Left', 'Center', 'Right']" [(ngModel)]="align" [allowEmpty]="false" />
 * ```
 *
 * An `ng-template[hxSelectButtonOption]` replaces the label, for example with an SVG icon; each button then
 * takes the option label as its `aria-label`.
 *
 * In an `<hx-field group>` the field names the group, and the buttons carry its hint and error as their
 * description.
 */
@Component({
  selector: 'hx-select-button',
  imports: [NgTemplateOutlet, HxTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HxSelectButton), multi: true },
  ],
  host: {
    class: 'hx-select-button',
    role: 'group',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-labelledby]': 'ariaLabelledby()',
    '[class.hx-select-button-sm]': "size() === 'small'",
    '[class.hx-select-button-lg]': "size() === 'large'",
    '[class.hx-select-button-fluid]': 'fluid()',
    '[class.hx-select-button-invalid]': 'showsInvalid()',
    '[class.hx-select-button-disabled]': 'isDisabled()',
  },
  templateUrl: './select-button.html',
})
export class HxSelectButton implements ControlValueAccessor, FormValueControl<unknown> {
  readonly options = input<readonly unknown[]>([]);
  readonly optionLabel = input<Accessor<never, string>>('label');
  readonly optionValue = input<Accessor<never, unknown>>('value');
  readonly optionDisabled = input<Accessor<never, boolean>>('disabled');
  /** Several options can be chosen; the value is then an array. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Whether the chosen option can be switched off again (single choice). */
  readonly allowEmpty = input(true, { transform: booleanAttribute });
  readonly size = input<HxSelectButtonSize>('medium');
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>();
  readonly ariaLabelledby = input<string>();
  /** The `id` of a text that describes the buttons. */
  readonly ariaDescribedby = input<string | null>();
  /** Each option shows its label in a tooltip on hover and keyboard focus. */
  readonly optionTooltip = input(false, { transform: booleanAttribute });

  // The signal-forms contract (FormValueControl): value, disabled, invalid, touch.
  readonly value = model<unknown>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  readonly #cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.#cvaDisabled());

  /** The surrounding `hx-field`, when this is the control it wires. */
  readonly #field = inject(HX_FIELD, { optional: true });
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly field = computed(() =>
    this.#field?.control() === this.#host.nativeElement ? this.#field : null,
  );
  // inside a field the buttons show as invalid with it (once touched), not as soon as the value is invalid
  protected readonly showsInvalid = computed(() => this.field()?.invalid() ?? this.invalid());
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.field()?.describedBy()].filter(Boolean).join(' ') || null,
  );

  protected readonly optionTemplate = contentChild(HxSelectButtonOption);

  protected readonly items = computed<HxOption[]>(() =>
    resolveOptions(this.options(), this.optionLabel(), this.optionValue(), this.optionDisabled()),
  );

  #onChange: (value: unknown) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    this.value.set(value ?? (this.multiple() ? [] : null));
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.#onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.#cvaDisabled.set(disabled);
  }

  protected isChecked(item: HxOption): boolean {
    const current = this.value();
    return this.multiple()
      ? Array.isArray(current) && current.some((v) => Object.is(v, item.value))
      : Object.is(current, item.value);
  }

  protected toggle(item: HxOption): void {
    const checked = this.isChecked(item);
    let next: unknown;
    if (this.multiple()) {
      const current = Array.isArray(this.value()) ? (this.value() as unknown[]) : [];
      next = checked ? current.filter((v) => !Object.is(v, item.value)) : [...current, item.value];
    } else if (checked) {
      if (!this.allowEmpty()) return;
      next = null;
    } else {
      next = item.value;
    }
    this.value.set(next);
    this.#onChange(next);
  }

  protected onBlur(): void {
    this.#onTouched();
    this.touch.emit();
  }
}
