import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { FormValueControl } from '@angular/forms/signals';
import { HX_FIELD } from '../internal/field/context';
import { nextId } from '../internal/ids';
import { hxBindingFromEvent, hxIsBindingAllowed } from '../kbd/binding';
import { HxKbd } from '../kbd/kbd';
import { hxShortcut } from '../kbd/shortcut';

export type HxShortcutRecorderSize = 'small' | 'medium' | 'large';

/**
 * A form control that records a keyboard shortcut. A click on the button starts recording; the next key combination
 * that `hxBindingFromEvent` turns into an allowed binding becomes the value (an `hxShortcut` spec such as
 * `Mod+Shift+K`, or `null`). Escape, a blur and a second click cancel and keep the old value.
 *
 * While recording every key event is stopped (`preventDefault` and `stopPropagation`), so no shortcut of the app
 * runs. `recording` is a signal and `recordingChange` an output: an app can switch native menu accelerators off
 * meanwhile.
 *
 * ```html
 * <hx-shortcut-recorder ariaLabel="Open the palette" [(ngModel)]="palette" />
 * ```
 *
 * A combination that is not allowed (no Ctrl, Alt or Cmd, unless `allowPlain`) is not taken; the reason is read out
 * in a polite live region. It works with `ngModel`, reactive forms, signal forms (`[formField]`) and inside
 * `hx-field`.
 */
@Component({
  selector: 'hx-shortcut-recorder',
  imports: [HxKbd],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HxShortcutRecorder), multi: true },
  ],
  host: {
    class: 'hx-shortcut-recorder',
    '[class.hx-shortcut-recorder-sm]': "size() === 'small'",
    '[class.hx-shortcut-recorder-lg]': "size() === 'large'",
    '[class.hx-shortcut-recorder-recording]': 'recording()',
    '[class.hx-shortcut-recorder-invalid]': 'showsInvalid()',
    '[class.hx-shortcut-recorder-disabled]': 'isDisabled()',
    '(focusout)': 'onFocusOut($event)',
  },
  templateUrl: './shortcut-recorder.html',
})
export class HxShortcutRecorder implements ControlValueAccessor, FormValueControl<string | null> {
  /** Accept a binding without a modifier too (`K`, `Shift+K`). */
  readonly allowPlain = input(false, { transform: booleanAttribute });
  /** The `id` of the button, for a `<label for>`. */
  readonly inputId = input<string>();
  /** The name of the control; the button's name is this and the current shortcut. */
  readonly ariaLabel = input('Shortcut');
  readonly ariaLabelledby = input<string>();
  /** The `id` of a text that describes the control. */
  readonly ariaDescribedby = input<string>();
  /** The text while there is no value. */
  readonly emptyLabel = input('Not set');
  /** The text while recording. */
  readonly recordingLabel = input('Press a shortcut…');
  /** The name of the clear button. */
  readonly clearLabel = input('Clear shortcut');
  readonly size = input<HxShortcutRecorderSize>('medium');

  // The signal-forms contract (FormValueControl): value, disabled, invalid, touch.
  readonly value = model<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  /** Emits when recording starts (`true`) and ends (`false`). */
  readonly recordingChange = output<boolean>();

  readonly #recording = signal(false);
  /** Whether the control waits for a key combination. */
  readonly recording = this.#recording.asReadonly();

  readonly #cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.#cvaDisabled());

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #field = inject(HX_FIELD, { optional: true });
  protected readonly field = computed(() =>
    this.#field?.control() === this.#host.nativeElement ? this.#field : null,
  );
  protected readonly showsInvalid = computed(() => this.field()?.invalid() ?? this.invalid());

  protected readonly generatedId = nextId('hx-shortcut-recorder');
  protected readonly buttonId = computed(
    () => this.inputId() ?? this.field()?.controlId ?? this.generatedId,
  );
  protected readonly valueId = `${this.generatedId}-value`;
  protected readonly describedBy = computed(() =>
    [this.ariaDescribedby(), this.field()?.describedBy(), `${this.generatedId}-message`]
      .filter(Boolean)
      .join(' '),
  );
  protected readonly messageId = `${this.generatedId}-message`;
  /** Why the last combination was not taken; empty otherwise. */
  protected readonly message = signal('');

  protected readonly keys = computed(() => {
    const value = this.value();
    if (!value) return [];
    try {
      return [...hxShortcut(value).keys];
    } catch {
      return [value];
    }
  });
  protected readonly accessibleName = computed(() => {
    const state = this.recording()
      ? this.recordingLabel()
      : this.keys().join('+') || this.emptyLabel();
    return `${this.ariaLabel()}: ${state}`;
  });
  /** With a label in the field, the name is that label and the text of the button. */
  protected readonly labelledBy = computed(() => {
    const own = this.ariaLabelledby();
    const label = own ?? this.field()?.labelId();
    return label ? `${label} ${this.valueId}` : null;
  });

  protected readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');

  #onChange: (value: string | null) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: string | null) => void): void {
    this.#onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.#cvaDisabled.set(disabled);
    if (disabled) this.#stop();
  }

  /** Focuses the button (signal forms call this to focus the control). */
  focus(options?: FocusOptions): void {
    this.button()?.nativeElement.focus(options);
  }

  protected toggle(): void {
    if (this.isDisabled()) return;
    if (this.#recording()) this.#stop();
    else this.#start();
  }

  protected clear(): void {
    if (this.isDisabled()) return;
    this.#stop();
    this.value.set(null);
    this.#onChange(null);
    this.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.#recording()) return;
    event.preventDefault();
    event.stopPropagation();
    if (
      event.key === 'Escape' &&
      !(event.ctrlKey || event.altKey || event.shiftKey || event.metaKey)
    ) {
      this.#stop();
      return;
    }
    const binding = hxBindingFromEvent(event);
    if (binding === null) return; // only modifiers so far
    if (!this.allowPlain() && !hxIsBindingAllowed(binding)) {
      this.message.set('needs Ctrl, Alt or Cmd');
      return;
    }
    this.#stop();
    this.value.set(binding);
    this.#onChange(binding);
  }

  /** The key that ends a recording must not click the button on its release. */
  protected onKeyup(event: KeyboardEvent): void {
    if (!this.#recording()) return;
    event.preventDefault();
    event.stopPropagation();
  }

  protected onBlur(): void {
    this.#stop();
  }

  protected onFocusOut(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (host.contains(event.relatedTarget as Node | null)) return;
    this.#onTouched();
    this.touch.emit();
  }

  #start(): void {
    this.message.set('');
    this.#recording.set(true);
    this.recordingChange.emit(true);
  }

  #stop(): void {
    this.message.set('');
    if (!this.#recording()) return;
    this.#recording.set(false);
    this.recordingChange.emit(false);
  }
}
