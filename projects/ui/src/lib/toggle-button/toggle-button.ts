import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { FormValueControl } from '@angular/forms/signals';

export type HxToggleButtonSize = 'small' | 'medium' | 'large';

/**
 * An icon of the app (usually an inline SVG that draws with `currentColor`) projected into
 * `hx-toggle-button`. It takes the icon colors of the button and is hidden from assistive technology.
 *
 * ```html
 * <hx-toggle-button ariaLabel="Pin" onLabel="" offLabel=""><svg hxIcon viewBox="0 0 24 24">…</svg></hx-toggle-button>
 * ```
 */
@Directive({
  selector: '[hxIcon]',
  host: { class: 'hx-toggle-button-icon', 'aria-hidden': 'true' },
})
export class HxToggleButtonIcon {}

/**
 * A two-state button with its own labels for on and off. It is a native `<button>` with `aria-pressed`, and
 * works with `ngModel`, reactive forms and signal forms (`[formField]`) like `hx-select`.
 *
 * ```html
 * <hx-toggle-button onLabel="Subscribed" offLabel="Subscribe" onIcon="pi pi-check" [(ngModel)]="subscribed" />
 * <hx-toggle-button ariaLabel="Bold" onIcon="pi pi-bold" offIcon="pi pi-bold" onLabel="" offLabel="" [(value)]="bold" />
 * ```
 *
 * An app without an icon font projects its icons with `hxIcon` (`HxToggleButtonIcon`).
 *
 * With only icons, give `ariaLabel`. An `ariaLabel` is also the stable name when the labels change with the
 * state: `aria-pressed` already tells the state.
 */
@Component({
  selector: 'hx-toggle-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HxToggleButton), multi: true },
  ],
  host: {
    class: 'hx-toggle-button',
    '[class.hx-toggle-button-sm]': "size() === 'small'",
    '[class.hx-toggle-button-lg]': "size() === 'large'",
    '[class.hx-toggle-button-fluid]': 'fluid()',
    '[class.hx-toggle-button-checked]': 'value()',
    '[class.hx-toggle-button-invalid]': 'invalid()',
    '[class.hx-toggle-button-disabled]': 'isDisabled()',
  },
  templateUrl: './toggle-button.html',
})
export class HxToggleButton implements ControlValueAccessor, FormValueControl<boolean> {
  readonly onLabel = input('Yes');
  readonly offLabel = input('No');
  /** Icon classes (for example `pi pi-check`) shown while on or off. */
  readonly onIcon = input('');
  readonly offIcon = input('');
  readonly size = input<HxToggleButtonSize>('medium');
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The `id` of the button, for a `<label for>`. */
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  readonly ariaLabelledby = input<string>();

  // The signal-forms contract (FormValueControl): value, disabled, invalid, touch.
  readonly value = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  readonly #cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.#cvaDisabled());
  protected readonly label = computed(() => (this.value() ? this.onLabel() : this.offLabel()));
  protected readonly icon = computed(() => (this.value() ? this.onIcon() : this.offIcon()));

  #onChange: (value: boolean) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: boolean | null): void {
    this.value.set(!!value);
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.#onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.#cvaDisabled.set(disabled);
  }

  protected toggle(): void {
    const next = !this.value();
    this.value.set(next);
    this.#onChange(next);
  }

  protected onBlur(): void {
    this.#onTouched();
    this.touch.emit();
  }
}
