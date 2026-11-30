import { Directive, forwardRef, signal } from '@angular/core';
import { HX_FORM, type HxFormContext } from '../internal/field/context';

/**
 * Records whether its form was submitted, so each `hx-field` inside shows its error only after the first submit,
 * and from then on whenever its control is invalid, also when the user leaves it. It listens to the native `submit`
 * and `reset` events, so reactive, template-driven and signal forms all work. It does not submit, validate or reset
 * values.
 *
 * ```html
 * <form hxForm [formGroup]="form" (ngSubmit)="save()">
 *   <hx-field label="Name" error="Enter your name">
 *     <input hx-input formControlName="name" />
 *   </hx-field>
 * </form>
 * ```
 *
 * A form that stays alive while the app resets its values, as in a dialog, calls `reset()` with it.
 */
@Directive({
  selector: 'form[hxForm]',
  exportAs: 'hxForm',
  providers: [{ provide: HX_FORM, useExisting: forwardRef(() => HxForm) }],
  host: {
    '(submit)': 'onSubmit()',
    '(reset)': 'reset()',
  },
})
export class HxForm implements HxFormContext {
  readonly #submitted = signal(false);
  /** Whether the form was submitted since it was created or last reset. */
  readonly submitted = this.#submitted.asReadonly();

  /** Forgets the submit: the fields show no error until the next one. */
  reset(): void {
    this.#submitted.set(false);
  }

  protected onSubmit(): void {
    this.#submitted.set(true);
  }
}
