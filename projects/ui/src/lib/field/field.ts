import {
  type AfterContentChecked,
  afterEveryRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  isDevMode,
  signal,
  viewChild,
} from '@angular/core';
import { type AbstractControl, NgControl, Validators } from '@angular/forms';
import { FormField } from '@angular/forms/signals';
import { merge, type Subscription } from 'rxjs';
import { HxInputGroup } from '../input-group/input-group';
import { HX_FIELD, HX_FORM, type HxFieldContext } from '../internal/field/context';
import { nextId } from '../internal/ids';

/**
 * The composite Helix controls: the field wires their host, matched before any `input` inside, and writes nothing
 * into it. Each reads `HX_FIELD` and binds the attributes itself; the label points at its `target`.
 */
const COMPOSITE_CONTROLS: Readonly<Record<string, string>> = {
  'hx-select': '.hx-select-trigger',
  'hx-input-number': 'input',
  'hx-password': 'input',
  'hx-auto-complete': '.hx-auto-complete-input',
  'hx-date-picker': '.hx-date-picker-input',
  'hx-date-time-picker': '.hx-date-time-picker-input',
  'hx-time-picker': '.hx-time-picker-input',
  'hx-multi-select': '.hx-multi-select-trigger',
  'hx-date-time-range-picker': '.hx-date-picker-input',
  'hx-shortcut-recorder': '.hx-shortcut-recorder-button',
  'hx-chips-input': '.hx-chips-input-field',
};

/** The composite controls that take a `group` field as their group; each reads `HX_FIELD` like the ones above. */
const GROUP_CONTROL_SELECTOR = 'hx-slider, hx-select-button';

const COMPOSITE_SELECTOR = Object.keys(COMPOSITE_CONTROLS).join(', ');

/** In document order a composite host or an input group comes before the elements inside it. */
const CONTROL_SELECTOR = ['hx-input-group', COMPOSITE_SELECTOR, 'input, textarea, select'].join(
  ', ',
);

/** The input a field wires in an input group: the first of the app, not one in a composite control's template. */
function groupedInput(group: Element): Element | null {
  const inputs = Array.from(group.querySelectorAll('input[hx-input]'));
  return inputs.find((input) => !input.closest(COMPOSITE_SELECTOR)) ?? null;
}

interface ControlState {
  invalid: boolean;
  touched: boolean;
  required: boolean;
  message?: string;
}

/**
 * A form field around one control (`hx-input`, `hx-checkbox`, `hx-radio`, `hx-switch`, `hx-select`,
 * `hx-input-number`, `hx-password`, `hx-auto-complete`, `hx-date-picker`, `hx-date-time-picker`,
 * `hx-time-picker`, `hx-multi-select`, `hx-date-time-range-picker` or `hx-chips-input`): the label, the hint, the error and the required marker, with `id`/`for`, `aria-describedby`,
 * `aria-invalid` and `aria-required` wired for it. The control stays what it is, in template-driven, reactive and
 * signal forms. In an `hx-input-group` the field wires the first `input[hx-input]`; buttons and addons get nothing.
 *
 * ```html
 * <hx-field label="Email" hint="We never share it">
 *   <input hx-input type="email" [formField]="signup.email" />
 * </hx-field>
 * <hx-field label="Name" error="Enter your name">
 *   <input hx-input formControlName="name" />
 * </hx-field>
 * ```
 *
 * With `group` the field holds the controls of one question (several `input[hx-radio]`), an `hx-slider` or an
 * `hx-select-button`: the label names a group element around them instead of pointing at one control.
 *
 * ```html
 * <hx-field label="Theme" group error="Pick a theme">
 *   <label><input type="radio" hx-radio value="light" formControlName="theme" /> Light</label>
 *   <label><input type="radio" hx-radio value="dark" formControlName="theme" /> Dark</label>
 * </hx-field>
 * ```
 *
 * With a form bound to the control, the control is invalid and the error shows once it is invalid and touched.
 * Inside a `form[hxForm]` it shows once it is invalid and the form was submitted instead.
 * The error is `error`, else (signal forms) the `message` of the field's first error. Without a form, a set
 * `error` shows at once.
 */
@Component({
  selector: 'hx-field',
  exportAs: 'hx-field',
  templateUrl: './field.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HX_FIELD, useExisting: forwardRef(() => HxField) }],
  host: {
    class: 'hx-field',
    '[class.hx-field-invalid]': 'invalid() === true',
    '[class.hx-field-group]': 'group()',
    // the stylesheets of the controls drop their `ng-invalid ng-touched` look below this class
    '[class.hx-field-unsubmitted]': 'unsubmitted()',
  },
})
export class HxField implements HxFieldContext, AfterContentChecked {
  /** The visible label of the control. */
  readonly label = input<string>();
  /** Help text below the control. */
  readonly hint = input<string>();
  /** The error text; it replaces the message of the form's error. */
  readonly error = input<string | null>();
  /** Marks the control as required; a `required` validator or attribute of the control does so as well. */
  readonly required = input(false, { transform: booleanAttribute });
  /**
   * The label names a group around the controls, a `radiogroup` for `input[hx-radio]`, which gets the field's
   * ARIA attributes; nothing is written into the controls.
   */
  readonly group = input(false, { transform: booleanAttribute });

  readonly #form = inject(HX_FORM, { optional: true });

  readonly controlId = nextId('hx-field-control');
  protected readonly labelElementId = nextId('hx-field-label');
  protected readonly hintId = nextId('hx-field-hint');
  protected readonly errorId = nextId('hx-field-error');

  private readonly inputGroup = contentChild<HxInputGroup, ElementRef<HTMLElement>>(HxInputGroup, {
    read: ElementRef,
  });
  private readonly formFields = contentChildren(FormField, {
    descendants: true,
  });
  private readonly formFieldHosts = contentChildren<FormField<unknown>, ElementRef<Element>>(
    FormField,
    { descendants: true, read: ElementRef },
  );
  private readonly ngControls = contentChildren(NgControl, {
    descendants: true,
  });
  private readonly ngControlHosts = contentChildren<NgControl, ElementRef<Element>>(NgControl, {
    descendants: true,
    read: ElementRef,
  });
  private readonly formField = computed(
    () => this.#ofWiredControl(this.formFields(), this.formFieldHosts())[0],
  );
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');

  /** The host element of the control. */
  readonly control = signal<Element | null>(null);
  /** The id the label points at. */
  protected readonly labelFor = signal<string | null>(null);
  readonly #requiredAttribute = signal(false);
  readonly #holdsRadios = signal(false);
  protected readonly groupRole = computed(() => (this.#holdsRadios() ? 'radiogroup' : 'group'));

  readonly #reactiveState = signal<ControlState | null>(null, {
    equal: (a, b) =>
      a?.invalid === b?.invalid && a?.touched === b?.touched && a?.required === b?.required,
  });

  /** The state of the form behind the control; `null` without one. */
  readonly #state = computed<ControlState | null>(() => {
    // signal forms also provide an `NgControl`, so their directive comes first
    const field = this.formField();
    if (!field) return this.#reactiveState();
    const state = field.state();
    return {
      invalid: state.invalid(),
      touched: state.touched(),
      required: state.required(),
      message: state.errors()[0]?.message,
    };
  });

  readonly labelId = computed(() => (this.label() ? this.labelElementId : null));

  /** Inside an `hxForm` that was not submitted yet. */
  protected readonly unsubmitted = computed(() => !!this.#form && !this.#form.submitted());

  readonly invalid = computed(() => {
    const state = this.#state();
    // after the first submit of an `hxForm` every invalid field shows it, so also one the user leaves
    if (state) return state.invalid && (this.#form ? this.#form.submitted() : state.touched);
    return this.error() ? true : null;
  });

  readonly isRequired = computed(
    () => this.required() || !!this.#state()?.required || this.#requiredAttribute(),
  );

  protected readonly message = computed(() =>
    this.invalid() ? this.error() || this.#state()?.message || null : null,
  );

  readonly describedBy = computed(
    () =>
      [this.hint() ? this.hintId : null, this.message() ? this.errorId : null]
        .filter(Boolean)
        .join(' ') || null,
  );

  #watched: readonly AbstractControl[] = [];
  #subscription?: Subscription;
  #reportedEmptyInputGroup = false;
  /** The attributes the field itself put on a native control: only those are taken away again. */
  readonly #written = new Set<string>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#subscription?.unsubscribe());
    afterEveryRender(() => this.#wire());
  }

  ngAfterContentChecked(): void {
    // reactive and template-driven forms: the control may be set or replaced by any change detection
    const controls = this.formField() ? [] : this.#boundControls();
    if (
      controls.length !== this.#watched.length ||
      controls.some((control, i) => control !== this.#watched[i])
    ) {
      this.#subscription?.unsubscribe();
      this.#watched = controls;
      // touched and status changes made in code (`markAllAsTouched`, `setErrors`) arrive here
      this.#subscription = merge(...controls.map((control) => control.events)).subscribe(() =>
        this.#read(controls),
      );
    }
    this.#read(controls);
  }

  /**
   * The form controls the field follows: the first one, or in a group all of them, as each template-driven radio
   * has a control of its own and only the one the user leaves is touched.
   */
  #boundControls(): AbstractControl[] {
    const directives = this.group()
      ? this.ngControls()
      : this.#ofWiredControl(this.ngControls(), this.ngControlHosts()).slice(0, 1);
    return directives.map((directive) => directive.control).filter((control) => !!control);
  }

  /**
   * The form directives that can belong to the wired control: with an input group only those on its input, as an
   * addon or a button of the group may be bound to a form too.
   */
  #ofWiredControl<T>(
    directives: readonly T[],
    hosts: readonly ElementRef<Element>[],
  ): readonly T[] {
    const group = this.group() ? undefined : this.inputGroup();
    if (!group) return directives;
    const input = groupedInput(group.nativeElement);
    return directives.filter((_, i) => hosts[i]?.nativeElement === input);
  }

  #read(controls: readonly AbstractControl[]): void {
    this.#reactiveState.set(
      controls.length
        ? {
            invalid: controls.some((control) => control.invalid),
            touched: controls.some((control) => control.touched),
            required: controls.some((control) =>
              // oxlint-disable-next-line typescript/unbound-method -- static validator functions, compared by reference
              [Validators.required, Validators.requiredTrue].some((v) => control.hasValidator(v)),
            ),
          }
        : null,
    );
  }

  #wire(): void {
    const box = this.box().nativeElement;
    const group = this.group();
    let control = box.querySelector(group ? GROUP_CONTROL_SELECTOR : CONTROL_SELECTOR);
    if (control?.localName === 'hx-input-group') {
      control = groupedInput(control);
      if (!control) this.#reportEmptyInputGroup();
    }
    if (control !== this.control()) {
      this.control.set(control);
      this.#written.clear();
    }
    this.#holdsRadios.set(group && !!box.querySelector('input[hx-radio]'));
    this.#requiredAttribute.set(
      group ? !!box.querySelector('[required]') : !!control?.hasAttribute('required'),
    );
    // a group is named by `aria-labelledby`, a `<label for>` has nothing to point at
    if (group || !control) {
      this.labelFor.set(null);
      return;
    }
    // a composite control binds the context itself: its focusable element is in its own template
    const target = COMPOSITE_CONTROLS[control.localName];
    if (target) {
      this.labelFor.set(control.querySelector(target)?.id || null);
      return;
    }
    if (!control.id) control.id = this.controlId;
    this.labelFor.set(control.id);
    this.#describe(control);
    this.#flag(control, 'aria-invalid', this.invalid() === true);
    this.#flag(control, 'aria-required', this.isRequired());
  }

  #reportEmptyInputGroup(): void {
    if (this.#reportedEmptyInputGroup || !isDevMode()) return;
    this.#reportedEmptyInputGroup = true;
    console.error(
      `hx-field "${this.label() ?? ''}": its hx-input-group has no input[hx-input] to wire.`,
    );
  }

  /** Keeps the ids the app put in `aria-describedby` and adds those of the shown texts. */
  #describe(control: Element): void {
    const current = control.getAttribute('aria-describedby');
    const others = (current ?? '')
      .split(/\s+/)
      .filter((id) => id && id !== this.hintId && id !== this.errorId);
    const next = [...others, this.describedBy()].filter(Boolean).join(' ');
    if (next === (current ?? '')) return;
    if (next) control.setAttribute('aria-describedby', next);
    else control.removeAttribute('aria-describedby');
  }

  #flag(control: Element, name: string, on: boolean): void {
    if (on) {
      if (control.getAttribute(name) === 'true') return;
      control.setAttribute(name, 'true');
      this.#written.add(name);
    } else if (this.#written.delete(name)) {
      control.removeAttribute(name);
    }
  }
}
