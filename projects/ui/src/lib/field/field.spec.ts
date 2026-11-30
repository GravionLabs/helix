import { Component, CUSTOM_ELEMENTS_SCHEMA, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormField, form, required } from '@angular/forms/signals';
import { HxAutoComplete } from '../auto-complete/auto-complete';
import { HxCheckbox } from '../checkbox/checkbox';
import { HxDatePicker } from '../date-picker/date-picker';
import { HxDateTimePicker } from '../date-time-picker/date-time-picker';
import {
  HxDateTimeRangePicker,
  type HxDateTimeRangeValue,
} from '../date-time-range-picker/date-time-range-picker';
import { HxInput } from '../input/input';
import { HxInputGroup, HxInputGroupAddon } from '../input-group/input-group';
import { HxInputNumber } from '../input-number/input-number';
import { HxMultiSelect } from '../multi-select/multi-select';
import { HxPassword } from '../password/password';
import { HxRadio } from '../radio/radio';
import { HxSelect } from '../select/select';
import { HxSelectButton } from '../select-button/select-button';
import { HxSlider } from '../slider/slider';
import { HxSwitch } from '../switch/switch';
import { HxTimePicker } from '../time-picker/time-picker';
import { HxField } from './field';
import { HxForm } from './form';

async function render<T>(host: new () => T) {
  const fixture = TestBed.createComponent(host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  return fixture;
}

/** The parts of the field with the test id `name`, as the browser sees them. */
function parts(fixture: ComponentFixture<unknown>, name: string) {
  const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
    `[data-test="${name}"]`,
  )!;
  const control = field.querySelector<HTMLElement>('input, textarea, button')!;
  const label = field.querySelector('label');
  const hint = field.querySelector('.hx-field-hint');
  const error = field.querySelector('.hx-field-error')!;
  return {
    field,
    control,
    label,
    hint,
    error,
    message: () => error.textContent!.trim(),
    marker: () => field.querySelector('.hx-field-required'),
    describedBy: () => control.getAttribute('aria-describedby'),
    invalid: () => control.getAttribute('aria-invalid'),
    required: () => control.getAttribute('aria-required'),
  };
}

function blur(control: HTMLElement) {
  control.dispatchEvent(new Event('blur'));
  control.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
}

@Component({
  imports: [HxField, HxInput, HxCheckbox, HxSwitch, HxSelect, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <hx-field data-test="name" label="Name" hint="Your full name" error="Enter your name">
        <input hx-input formControlName="name" />
      </hx-field>
      <hx-field data-test="terms" label="Terms" error="Accept the terms">
        <input type="checkbox" hx-checkbox formControlName="terms" />
      </hx-field>
      <hx-field data-test="dark" label="Dark mode">
        <input type="checkbox" hx-switch formControlName="dark" />
      </hx-field>
      <hx-field data-test="city" label="City" hint="Where you live" error="Pick a city">
        <hx-select formControlName="city" [options]="['Rome', 'Oslo']" />
      </hx-field>
    </form>
  `,
})
class ReactiveHost {
  readonly form = new FormGroup({
    name: new FormControl('', Validators.required),
    terms: new FormControl(false, Validators.requiredTrue),
    dark: new FormControl(false),
    city: new FormControl<string | null>(null, Validators.required),
  });
}

@Component({
  imports: [HxField, HxInput, HxSelect, FormsModule],
  template: `
    <hx-field data-test="name" label="Name" error="Enter your name">
      <input hx-input name="name" [required]="mandatory()" [(ngModel)]="name" />
    </hx-field>
    <hx-field data-test="city" label="City" error="Pick a city">
      <hx-select required [options]="['Rome', 'Oslo']" [(ngModel)]="city" />
    </hx-field>
  `,
})
class TemplateHost {
  readonly mandatory = signal(true);
  name = '';
  city: string | null = null;
}

@Component({
  imports: [HxField, HxInput, HxCheckbox, HxSwitch, HxSelect, FormField],
  template: `
    <hx-field data-test="name" label="Name" [error]="override()">
      <input hx-input [formField]="signup.name" />
    </hx-field>
    <hx-field data-test="terms" label="Terms">
      <input type="checkbox" hx-checkbox [formField]="signup.terms" />
    </hx-field>
    <hx-field data-test="dark" label="Dark mode">
      <input type="checkbox" hx-switch [formField]="signup.dark" />
    </hx-field>
    <hx-field data-test="city" label="City">
      <hx-select [options]="['Rome', 'Oslo']" [formField]="signup.city" />
    </hx-field>
  `,
})
class SignalHost {
  readonly override = signal<string | null>(null);
  readonly model = signal({ name: '', terms: false, dark: false, city: '' });
  readonly signup = form(this.model, (path) => {
    required(path.name, { message: 'Name is required' });
    required(path.terms, { message: 'Terms are required' });
    required(path.city, { message: 'City is required' });
  });
}

@Component({
  imports: [HxField, HxInput, HxSelect],
  template: `
    <hx-field data-test="own" label="Name" [hint]="hint()" [error]="error()" [required]="mandatory()">
      <input hx-input id="own-id" aria-describedby="elsewhere" />
    </hx-field>
    <hx-field data-test="city" label="City">
      <hx-select inputId="own-city" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="bare"><input hx-input aria-invalid="true" aria-label="Bare" /></hx-field>
  `,
})
class PlainHost {
  readonly hint = signal<string | undefined>(undefined);
  readonly error = signal<string | null>(null);
  readonly mandatory = signal(false);
}

const SINGLE_INPUT = ['number', 'password', 'complete', 'date', 'dateTime', 'time'] as const;

const COMPOSITES = [
  HxInputNumber,
  HxPassword,
  HxAutoComplete,
  HxDatePicker,
  HxDateTimePicker,
  HxTimePicker,
];

@Component({
  imports: [HxField, ...COMPOSITES, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <hx-field data-test="number" label="Amount" hint="Help" error="Wrong">
        <hx-input-number formControlName="number" showButtons />
      </hx-field>
      <hx-field data-test="password" label="Password" hint="Help" error="Wrong">
        <hx-password formControlName="password" toggleMask />
      </hx-field>
      <hx-field data-test="complete" label="Country" hint="Help" error="Wrong">
        <hx-auto-complete formControlName="complete" dropdown />
      </hx-field>
      <hx-field data-test="date" label="Day" hint="Help" error="Wrong">
        <hx-date-picker formControlName="date" showIcon />
      </hx-field>
      <hx-field data-test="dateTime" label="Start" hint="Help" error="Wrong">
        <hx-date-time-picker formControlName="dateTime" showIcon />
      </hx-field>
      <hx-field data-test="time" label="Alarm" hint="Help" error="Wrong">
        <hx-time-picker formControlName="time" showIcon />
      </hx-field>
    </form>
  `,
})
class CompositeHost {
  readonly form = new FormGroup({
    number: new FormControl<number | null>(null, Validators.required),
    password: new FormControl('', Validators.required),
    complete: new FormControl<string | null>(null, Validators.required),
    date: new FormControl<Date | null>(null, Validators.required),
    dateTime: new FormControl<Date | null>(null, Validators.required),
    time: new FormControl<Date | null>(null, Validators.required),
  });
}

@Component({
  imports: [HxField, ...COMPOSITES],
  template: `
    <hx-field data-test="number" label="Amount">
      <hx-input-number inputId="own-number" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="password" label="Password">
      <hx-password inputId="own-password" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="complete" label="Country">
      <hx-auto-complete inputId="own-complete" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="date" label="Day">
      <hx-date-picker inputId="own-date" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="dateTime" label="Start">
      <hx-date-time-picker inputId="own-dateTime" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="time" label="Alarm">
      <hx-time-picker inputId="own-time" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
  `,
})
class OwnCompositeHost {}

@Component({
  imports: [HxField, ...COMPOSITES, FormField],
  template: `
    <hx-field data-test="number" label="Amount">
      <hx-input-number [formField]="values.number" />
    </hx-field>
    <hx-field data-test="password" label="Password">
      <hx-password [formField]="values.password" />
    </hx-field>
    <hx-field data-test="complete" label="Country">
      <hx-auto-complete [formField]="values.complete" />
    </hx-field>
    <hx-field data-test="date" label="Day">
      <hx-date-picker [formField]="values.date" />
    </hx-field>
    <hx-field data-test="dateTime" label="Start">
      <hx-date-time-picker [formField]="values.dateTime" />
    </hx-field>
    <hx-field data-test="time" label="Alarm">
      <hx-time-picker [formField]="values.time" />
    </hx-field>
  `,
})
class SignalCompositeHost {
  readonly model = signal({
    number: null as number | null,
    password: '',
    complete: null as string | null,
    date: null as Date | null,
    dateTime: null as Date | null,
    time: null as Date | null,
  });
  readonly values = form(this.model, (path) => {
    required(path.number, { message: 'Required' });
    required(path.password, { message: 'Required' });
    required(path.complete, { message: 'Required' });
    required(path.date, { message: 'Required' });
    required(path.dateTime, { message: 'Required' });
    required(path.time, { message: 'Required' });
  });
}

/** Composite hosts that do not read the field: whatever their inputs carry, the field wrote it. */
@Component({
  imports: [HxField],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <hx-field label="a" error="Wrong" required><hx-select><input /></hx-select></hx-field>
    <hx-field label="b" error="Wrong" required><hx-input-number><input /></hx-input-number></hx-field>
    <hx-field label="c" error="Wrong" required><hx-password><input /></hx-password></hx-field>
    <hx-field label="d" error="Wrong" required><hx-auto-complete><input /></hx-auto-complete></hx-field>
    <hx-field label="e" error="Wrong" required><hx-date-picker><input /></hx-date-picker></hx-field>
    <hx-field label="f" error="Wrong" required>
      <hx-date-time-picker><input /></hx-date-time-picker>
    </hx-field>
    <hx-field label="g" error="Wrong" required><hx-time-picker><input /></hx-time-picker></hx-field>
    <hx-field label="h" error="Wrong" required>
      <hx-multi-select><input /></hx-multi-select>
    </hx-field>
    <hx-field label="i" error="Wrong" required>
      <hx-date-time-range-picker><input /></hx-date-time-range-picker>
    </hx-field>
  `,
})
class UnwiredCompositeHost {}

@Component({
  imports: [HxField, HxMultiSelect, HxDateTimeRangePicker, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <hx-field data-test="many" label="Cities" hint="Help" error="Wrong">
        <hx-multi-select formControlName="many" [options]="['Rome', 'Oslo']" showClear />
      </hx-field>
      <hx-field data-test="range" label="Period" hint="Help" error="Wrong">
        <hx-date-time-range-picker formControlName="range" />
      </hx-field>
    </form>
  `,
})
class ListAndRangeHost {
  readonly form = new FormGroup({
    many: new FormControl<string[] | null>(null, Validators.required),
    range: new FormControl<HxDateTimeRangeValue | null>(null, Validators.required),
  });
}

@Component({
  imports: [HxField, HxMultiSelect, HxDateTimeRangePicker],
  template: `
    <hx-field data-test="many" label="Cities" hint="Help">
      <hx-multi-select inputId="own-many" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="range" label="Period" hint="Help">
      <hx-date-time-range-picker inputId="own-range" ariaDescribedby="elsewhere" [invalid]="true" />
    </hx-field>
    <hx-field data-test="label" label="Cities">
      <hx-multi-select ariaLabel="Visited cities" />
    </hx-field>
    <hx-field data-test="labelledby" label="Cities">
      <hx-multi-select ariaLabelledby="heading" />
    </hx-field>
    <hx-field data-test="unlabelled"><hx-multi-select /></hx-field>
  `,
})
class OwnListAndRangeHost {}

const INVALID_LOOK = '.hx-multi-select-invalid, .hx-date-picker-invalid';

/** The focusable element of the control in the field with the test id `name`. */
function target(fixture: ComponentFixture<unknown>, name: 'many' | 'range') {
  const selector = name === 'many' ? '[role="combobox"]' : 'input';
  const field = (fixture.nativeElement as HTMLElement).querySelector(`[data-test="${name}"]`)!;
  const control = field.querySelector<HTMLElement>(selector)!;
  return {
    field,
    control,
    label: field.querySelector('label')!,
    hint: field.querySelector('.hx-field-hint')!,
    error: field.querySelector('.hx-field-error')!,
    attr: (attribute: string) => control.getAttribute(attribute),
  };
}

describe('HxField', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each(['name', 'terms', 'dark', 'city'])(
    'labels the control of the %s field with a generated id',
    async (name) => {
      const { label, control } = parts(await render(ReactiveHost), name);

      expect(control.id).toMatch(/^hx-field-control-\d+$/);
      expect(label!.getAttribute('for')).toBe(control.id);
    },
  );

  it('works with reactive forms: invalid, error and description appear once touched', async () => {
    const fixture = await render(ReactiveHost);
    const name = parts(fixture, 'name');
    const city = parts(fixture, 'city');

    expect(name.invalid()).toBeNull();
    expect(name.message()).toBe('');
    expect(name.describedBy()).toBe(name.hint!.id);
    expect(name.required()).toBe('true');
    expect(city.invalid()).toBeNull();
    expect(city.describedBy()).toBe(city.hint!.id);
    expect(city.required()).toBe('true');
    expect(parts(fixture, 'terms').required()).toBe('true');
    expect(parts(fixture, 'dark').required()).toBeNull();
    expect(parts(fixture, 'dark').marker()).toBeNull();

    fixture.componentInstance.form.markAllAsTouched();
    await fixture.whenStable();

    expect(name.invalid()).toBe('true');
    expect(name.message()).toBe('Enter your name');
    expect(name.error.getAttribute('aria-live')).toBe('polite');
    expect(name.describedBy()).toBe(`${name.hint!.id} ${name.error.id}`);
    expect(city.invalid()).toBe('true');
    expect(city.describedBy()).toBe(`${city.hint!.id} ${city.error.id}`);
    expect(city.field.querySelector('.hx-select')!.classList).toContain('hx-select-invalid');
    expect(parts(fixture, 'terms').invalid()).toBe('true');
    expect(parts(fixture, 'dark').invalid()).toBeNull();

    fixture.componentInstance.form.patchValue({ name: 'Ada', city: 'Rome', terms: true });
    await fixture.whenStable();

    expect(name.invalid()).toBeNull();
    expect(name.message()).toBe('');
    expect(name.describedBy()).toBe(name.hint!.id);
    expect(city.invalid()).toBeNull();
    expect(city.describedBy()).toBe(city.hint!.id);
  });

  it('follows a control that is replaced', async () => {
    const fixture = await render(ReactiveHost);
    const name = parts(fixture, 'name');

    fixture.componentInstance.form.setControl('name', new FormControl('Ada'));
    await fixture.whenStable();
    fixture.componentInstance.form.markAllAsTouched();
    await fixture.whenStable();

    expect(name.invalid()).toBeNull();
    expect(name.required()).toBeNull();
  });

  it('works with template-driven forms: the required attribute and the touched state', async () => {
    const fixture = await render(TemplateHost);
    const name = parts(fixture, 'name');
    const city = parts(fixture, 'city');

    expect(name.required()).toBe('true');
    expect(name.marker()!.getAttribute('aria-hidden')).toBe('true');
    expect(city.required()).toBe('true');
    expect(name.invalid()).toBeNull();

    blur(name.control);
    blur(city.control);
    await fixture.whenStable();

    expect(name.invalid()).toBe('true');
    expect(name.message()).toBe('Enter your name');
    expect(name.describedBy()).toBe(name.error.id);
    expect(city.invalid()).toBe('true');
    expect(city.message()).toBe('Pick a city');

    fixture.componentInstance.mandatory.set(false);
    await fixture.whenStable();

    expect(name.required()).toBeNull();
    expect(name.marker()).toBeNull();
    expect(name.invalid()).toBeNull();
    expect(name.describedBy()).toBeNull();
  });

  it('works with signal forms: shows the message of the first error once touched', async () => {
    const fixture = await render(SignalHost);
    const name = parts(fixture, 'name');
    const city = parts(fixture, 'city');

    for (const field of ['name', 'terms', 'city']) {
      expect(parts(fixture, field).required()).toBe('true');
      expect(parts(fixture, field).invalid()).toBeNull();
      expect(parts(fixture, field).label!.getAttribute('for')).toBe(
        parts(fixture, field).control.id,
      );
    }
    // the select is invalid from the start for the form, but does not show it before a touch
    expect(city.field.querySelector('.hx-select')!.classList).not.toContain('hx-select-invalid');

    const { signup } = fixture.componentInstance;
    for (const field of [signup.name, signup.terms, signup.city, signup.dark])
      field().markAsTouched();
    await fixture.whenStable();

    expect(name.invalid()).toBe('true');
    expect(name.message()).toBe('Name is required');
    expect(name.describedBy()).toBe(name.error.id);
    expect(city.invalid()).toBe('true');
    expect(city.message()).toBe('City is required');
    expect(city.describedBy()).toBe(city.error.id);
    expect(parts(fixture, 'terms').message()).toBe('Terms are required');
    expect(parts(fixture, 'dark').invalid()).toBeNull();

    fixture.componentInstance.override.set('Tell us your name');
    await fixture.whenStable();
    expect(name.message()).toBe('Tell us your name');

    fixture.componentInstance.model.update((m) => ({ ...m, name: 'Ada' }));
    await fixture.whenStable();
    expect(name.invalid()).toBeNull();
    expect(name.message()).toBe('');
    expect(name.describedBy()).toBeNull();
  });

  it('keeps the id and the descriptions the app gave a control', async () => {
    const fixture = await render(PlainHost);
    const own = parts(fixture, 'own');
    const city = parts(fixture, 'city');

    expect(own.control.id).toBe('own-id');
    expect(own.label!.getAttribute('for')).toBe('own-id');
    expect(own.describedBy()).toBe('elsewhere');
    expect(city.control.id).toBe('own-city');
    expect(city.label!.getAttribute('for')).toBe('own-city');
    expect(city.describedBy()).toBe('elsewhere');
    // without a form and an error the field leaves the select's own `invalid` alone
    expect(city.invalid()).toBe('true');
  });

  it('shows a hint, an error and the required marker without a form, and takes them away', async () => {
    const fixture = await render(PlainHost);
    const host = fixture.componentInstance;
    host.hint.set('Help');
    host.error.set('Taken');
    host.mandatory.set(true);
    await fixture.whenStable();
    const own = parts(fixture, 'own');
    const hint = own.field.querySelector('.hx-field-hint')!;

    expect(own.describedBy()).toBe(`elsewhere ${hint.id} ${own.error.id}`);
    expect(own.invalid()).toBe('true');
    expect(own.required()).toBe('true');
    expect(own.marker()).not.toBeNull();

    host.hint.set(undefined);
    host.error.set(null);
    host.mandatory.set(false);
    await fixture.whenStable();

    expect(own.describedBy()).toBe('elsewhere');
    expect(own.invalid()).toBeNull();
    expect(own.required()).toBeNull();
    expect(own.marker()).toBeNull();
  });

  it('renders no label without one and keeps an aria-invalid the app set', async () => {
    const bare = parts(await render(PlainHost), 'bare');

    expect(bare.label).toBeNull();
    expect(bare.invalid()).toBe('true');
    expect(bare.describedBy()).toBeNull();
  });

  it.each(SINGLE_INPUT)(
    'wires the input of the %s control in a reactive form, invalid once touched',
    async (name) => {
      const fixture = await render(CompositeHost);
      const { label, control, hint, error, describedBy, invalid, required, field } = parts(
        fixture,
        name,
      );
      const host = field.querySelector('.hx-field-control')!.firstElementChild!;

      expect(control.localName).toBe('input');
      expect(control.id).toMatch(/^hx-field-control-\d+$/);
      expect(label!.getAttribute('for')).toBe(control.id);
      expect(required()).toBe('true');
      expect(invalid()).toBeNull();
      expect(describedBy()).toBe(hint!.id);
      expect(host.getAttribute('aria-describedby')).toBeNull();

      fixture.componentInstance.form.markAllAsTouched();
      await fixture.whenStable();

      expect(invalid()).toBe('true');
      expect(describedBy()).toBe(`${hint!.id} ${error.id}`);

      fixture.componentInstance.form.get(name)!.clearValidators();
      fixture.componentInstance.form.get(name)!.updateValueAndValidity();
      await fixture.whenStable();

      expect(invalid()).toBeNull();
      expect(required()).toBeNull();
      expect(describedBy()).toBe(hint!.id);
    },
  );

  it('points the step buttons of a number field at the id the field gave the input', async () => {
    const { field, control } = parts(await render(CompositeHost), 'number');

    const buttons = [...field.querySelectorAll('.hx-input-number-button')];

    expect(buttons.map((b) => b.getAttribute('aria-controls'))).toEqual([control.id, control.id]);
  });

  it.each(SINGLE_INPUT)(
    'keeps the id, the description and the own invalid state of the %s control without a form',
    async (name) => {
      const { label, control, describedBy, invalid, required } = parts(
        await render(OwnCompositeHost),
        name,
      );

      expect(control.id).toBe(`own-${name}`);
      expect(label!.getAttribute('for')).toBe(`own-${name}`);
      expect(describedBy()).toBe('elsewhere');
      expect(invalid()).toBe('true');
      expect(required()).toBeNull();
    },
  );

  it.each(SINGLE_INPUT)(
    'shows the %s control of a signal form as invalid only once it is touched',
    async (name) => {
      const fixture = await render(SignalCompositeHost);
      const { field, invalid, required } = parts(fixture, name);
      const shown = () => field.querySelector('[class*="-invalid"]:not(.hx-field-error)');

      expect(required()).toBe('true');
      expect(invalid()).toBeNull();
      expect(shown()).toBeNull();

      fixture.componentInstance.values[name]().markAsTouched();
      await fixture.whenStable();

      expect(invalid()).toBe('true');
      expect(field.classList).toContain('hx-field-invalid');
    },
  );

  it.each(['many', 'range'] as const)(
    'wires the %s control in a reactive form, invalid once touched',
    async (name) => {
      const fixture = await render(ListAndRangeHost);
      const { field, control, label, hint, error, attr } = target(fixture, name);
      const host = field.querySelector('.hx-field-control')!.firstElementChild!;

      expect(control.id).toMatch(/^hx-field-control-\d+$/);
      expect(label.getAttribute('for')).toBe(control.id);
      expect(attr('aria-required')).toBe('true');
      expect(attr('aria-invalid')).toBeNull();
      expect(attr('aria-describedby')).toBe(hint.id);
      expect(field.querySelector(INVALID_LOOK)).toBeNull();

      blur(control);
      await fixture.whenStable();

      expect(attr('aria-invalid')).toBe('true');
      expect(attr('aria-describedby')).toBe(`${hint.id} ${error.id}`);
      expect(field.querySelector(INVALID_LOOK)).not.toBeNull();
      expect(host.getAttributeNames().filter((n) => /^(id|aria-)/.test(n))).toEqual([]);

      fixture.componentInstance.form.get(name)!.clearValidators();
      fixture.componentInstance.form.get(name)!.updateValueAndValidity();
      await fixture.whenStable();

      expect(attr('aria-invalid')).toBeNull();
      expect(attr('aria-required')).toBeNull();
      expect(attr('aria-describedby')).toBe(hint.id);
    },
  );

  it.each(['many', 'range'] as const)(
    'keeps the id, the description and the own invalid state of the %s control without a form',
    async (name) => {
      const { label, control, hint, attr } = target(await render(OwnListAndRangeHost), name);

      expect(control.id).toBe(`own-${name}`);
      expect(label.getAttribute('for')).toBe(`own-${name}`);
      expect(attr('aria-describedby')).toBe(`elsewhere ${hint.id}`);
      expect(attr('aria-invalid')).toBe('true');
      expect(attr('aria-required')).toBeNull();
    },
  );

  it('names the multi-select trigger with the label unless the app named it', async () => {
    const fixture = await render(OwnListAndRangeHost);
    const trigger = (name: string) =>
      (fixture.nativeElement as HTMLElement).querySelector(
        `[data-test="${name}"] [role="combobox"]`,
      )!;
    const label = target(fixture, 'many').label;

    expect(label.id).toMatch(/^hx-field-label-\d+$/);
    expect(trigger('many').getAttribute('aria-labelledby')).toBe(label.id);
    expect(trigger('label').getAttribute('aria-labelledby')).toBeNull();
    expect(trigger('label').getAttribute('aria-label')).toBe('Visited cities');
    expect(trigger('labelledby').getAttribute('aria-labelledby')).toBe('heading');
    expect(trigger('unlabelled').getAttribute('aria-labelledby')).toBeNull();
  });

  it('writes no attribute into the template of a composite host', async () => {
    const fixture = await render(UnwiredCompositeHost);
    const root = fixture.nativeElement as HTMLElement;
    const inputs = [...root.querySelectorAll('input')];

    expect(inputs).toHaveLength(9);
    for (const input of inputs) expect(input.getAttributeNames()).toEqual([]);
    for (const control of root.querySelectorAll('.hx-field-control > *'))
      expect(control.getAttributeNames().filter((n) => /^(id|aria-)/.test(n))).toEqual([]);
  });
});

@Component({
  imports: [HxField, HxRadio, HxSlider, HxSelectButton, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <hx-field data-test="theme" label="Theme" group hint="For this device" error="Pick a theme">
        <label><input type="radio" hx-radio formControlName="theme" value="light" /> Light</label>
        <label><input type="radio" hx-radio formControlName="theme" value="dark" /> Dark</label>
      </hx-field>
      <hx-field data-test="volume" label="Volume" group hint="Percent" error="Too quiet">
        <hx-slider formControlName="volume" />
      </hx-field>
      <hx-field data-test="price" label="Price" group hint="In euros" error="Narrow the range">
        <hx-slider range ariaDescribedby="elsewhere" formControlName="price" />
      </hx-field>
      <hx-field data-test="align" label="Alignment" group hint="Of the text" error="Pick one">
        <hx-select-button formControlName="align" [options]="['Left', 'Right']" />
      </hx-field>
    </form>
  `,
})
class GroupHost {
  readonly form = new FormGroup({
    theme: new FormControl<string | null>(null, Validators.required),
    volume: new FormControl(0, [Validators.required, Validators.min(1)]),
    price: new FormControl<[number, number]>(
      [0, 100],
      [Validators.required, () => ({ wide: true })],
    ),
    align: new FormControl<string | null>(null, Validators.required),
  });
}

@Component({
  imports: [HxField, HxRadio, FormsModule],
  template: `
    <hx-field data-test="theme" label="Theme" group error="Pick a theme">
      <label><input type="radio" hx-radio name="theme" value="light" required [(ngModel)]="theme" /> Light</label>
      <label><input type="radio" hx-radio name="theme" value="dark" required [(ngModel)]="theme" /> Dark</label>
    </hx-field>
  `,
})
class TemplateRadiosHost {
  theme: string | null = null;
}

@Component({
  imports: [HxField, HxRadio, HxSlider, FormField],
  template: `
    <hx-field data-test="theme" label="Theme" group>
      <label><input type="radio" hx-radio value="light" [formField]="settings.theme" /> Light</label>
      <label><input type="radio" hx-radio value="dark" [formField]="settings.theme" /> Dark</label>
    </hx-field>
    <hx-field data-test="named" label="Price" group hint="In euros">
      <hx-slider range ariaLabelStart="Lowest" ariaLabelEnd="Highest" [value]="[1, 2]" />
    </hx-field>
    <hx-field data-test="plain" hint="No label">
      <hx-slider ariaLabel="Gain" />
    </hx-field>
  `,
})
class SignalGroupHost {
  readonly model = signal({ theme: '' });
  readonly settings = form(this.model, (path) => {
    required(path.theme, { message: 'Theme is required' });
  });
}

/** The parts of a `group` field: the group element, its texts and the focusable elements inside. */
function groupParts(fixture: ComponentFixture<unknown>, name: string) {
  const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
    `[data-test="${name}"]`,
  )!;
  const group = field.querySelector<HTMLElement>('.hx-field-control')!;
  return {
    field,
    group,
    label: field.querySelector<HTMLElement>('.hx-field-label')!,
    hint: field.querySelector<HTMLElement>('.hx-field-hint')!,
    error: field.querySelector<HTMLElement>('.hx-field-error')!,
    controls: [...group.querySelectorAll<HTMLElement>('input, button')],
    attr: (attribute: string) => group.getAttribute(attribute),
  };
}

describe('HxField with group', () => {
  it('names a radiogroup around the radios and writes nothing into them', async () => {
    const fixture = await render(GroupHost);
    const { field, group, label, hint, error, controls, attr } = groupParts(fixture, 'theme');

    expect(attr('role')).toBe('radiogroup');
    expect(field.querySelector('label.hx-field-label')).toBeNull();
    expect(label.id).toMatch(/^hx-field-label-\d+$/);
    expect(attr('aria-labelledby')).toBe(label.id);
    expect(attr('aria-describedby')).toBe(hint.id);
    expect(attr('aria-required')).toBe('true');
    expect(attr('aria-invalid')).toBeNull();
    expect(label.querySelector('.hx-field-required')).not.toBeNull();

    blur(controls[1]);
    await fixture.whenStable();

    expect(attr('aria-invalid')).toBe('true');
    expect(attr('aria-describedby')).toBe(`${hint.id} ${error.id}`);
    expect(error.textContent!.trim()).toBe('Pick a theme');
    for (const radio of controls)
      expect(radio.getAttributeNames().filter((n) => /^(id$|aria-)/.test(n))).toEqual([]);
    expect(group.children).toHaveLength(2);

    controls[0].click();
    await fixture.whenStable();

    expect(attr('aria-invalid')).toBeNull();
    expect(attr('aria-describedby')).toBe(hint.id);
  });

  it('shows template-driven radios as invalid when any of them is left', async () => {
    const fixture = await render(TemplateRadiosHost);
    const { controls, attr } = groupParts(fixture, 'theme');

    expect(attr('aria-required')).toBe('true');
    expect(attr('aria-invalid')).toBeNull();

    blur(controls[1]);
    await fixture.whenStable();

    expect(attr('aria-invalid')).toBe('true');
  });

  it('wires the radios of a signal form', async () => {
    const fixture = await render(SignalGroupHost);
    const { error, attr } = groupParts(fixture, 'theme');

    expect(attr('role')).toBe('radiogroup');
    expect(attr('aria-required')).toBe('true');
    expect(attr('aria-invalid')).toBeNull();

    fixture.componentInstance.settings.theme().markAsTouched();
    await fixture.whenStable();

    expect(attr('aria-invalid')).toBe('true');
    expect(attr('aria-describedby')).toBe(error.id);
    expect(error.textContent!.trim()).toBe('Theme is required');
  });

  it.each([
    { name: 'volume', thumbs: 1, own: [] },
    { name: 'price', thumbs: 2, own: ['elsewhere'] },
    { name: 'align', thumbs: 2, own: [] },
  ])('wires the $name control as a group', async ({ name, thumbs, own }) => {
    const fixture = await render(GroupHost);
    const { field, group, label, hint, error, controls, attr } = groupParts(fixture, name);
    const host = group.firstElementChild!;
    const described = () => controls.map((c) => c.getAttribute('aria-describedby'));

    expect(controls).toHaveLength(thumbs);
    expect(attr('role')).toBe('group');
    expect(attr('aria-labelledby')).toBe(label.id);
    expect(attr('aria-describedby')).toBe(hint.id);
    expect(attr('aria-required')).toBe('true');
    expect(attr('aria-invalid')).toBeNull();
    expect(described()).toEqual(controls.map(() => [...own, hint.id].join(' ')));
    expect(field.querySelector(INVALID_LOOK)).toBeNull();
    expect(controls.map((c) => c.id)).toEqual(controls.map(() => ''));

    blur(controls[0]);
    await fixture.whenStable();

    expect(attr('aria-invalid')).toBe('true');
    expect(described()).toEqual(controls.map(() => [...own, hint.id, error.id].join(' ')));
    expect(host.className).toMatch(/-invalid/);
    expect(host.getAttribute('aria-describedby')).toBeNull();
  });

  it('names a slider thumb with the label unless the app named it', async () => {
    const fixture = await render(GroupHost);
    for (const name of ['volume', 'price']) {
      const { label, controls } = groupParts(fixture, name);
      for (const thumb of controls) expect(thumb.getAttribute('aria-labelledby')).toBe(label.id);
    }

    const named = groupParts(await render(SignalGroupHost), 'named');
    expect(named.controls.map((c) => c.getAttribute('aria-labelledby'))).toEqual([null, null]);
    expect(named.controls.map((c) => c.getAttribute('aria-describedby'))).toEqual([
      named.hint.id,
      named.hint.id,
    ]);
  });

  it('leaves a field without group as it was', async () => {
    const { group, hint, controls } = groupParts(await render(SignalGroupHost), 'plain');

    expect(group.getAttributeNames().filter((n) => /^(role|aria-)/.test(n))).toEqual([]);
    expect(controls[0].getAttribute('aria-describedby')).toBe(hint.id);
  });
});

@Component({
  imports: [HxField, HxInput, HxInputGroup, HxInputGroupAddon, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <hx-field data-test="folder" label="Folder" hint="Where to clone" error="Choose a folder">
        <hx-input-group>
          <hx-input-group-addon>/</hx-input-group-addon>
          <input hx-input formControlName="folder" />
          <button type="button">Browse</button>
        </hx-input-group>
      </hx-field>
    </form>
  `,
})
class PathPickerHost {
  readonly form = new FormGroup({ folder: new FormControl('', Validators.required) });
}

@Component({
  imports: [
    HxField,
    HxInput,
    HxInputGroup,
    HxInputGroupAddon,
    HxInputNumber,
    HxSelect,
    ReactiveFormsModule,
    FormField,
  ],
  template: `
    <hx-field data-test="amount" label="Amount" error="Enter an amount">
      <hx-input-group>
        <hx-input-group-addon>
          <input type="checkbox" [formControl]="other" />
        </hx-input-group-addon>
        <hx-select [formControl]="other" [options]="['EUR']" />
        <hx-input-number [formControl]="other" />
        <input hx-input [formControl]="amount" />
      </hx-input-group>
    </hx-field>
    <hx-field data-test="signal" label="Folder">
      <hx-input-group>
        <hx-select [formField]="signup.currency" [options]="['EUR']" />
        <input hx-input [formField]="signup.folder" />
      </hx-input-group>
    </hx-field>
  `,
})
class MixedInputGroupHost {
  readonly other = new FormControl(false);
  readonly amount = new FormControl('', Validators.required);
  readonly model = signal({ currency: '', folder: '' });
  readonly signup = form(this.model, (path) => {
    required(path.folder, { message: 'Folder is required' });
  });
}

@Component({
  imports: [HxField, HxInput, HxInputGroup, HxInputNumber],
  template: `
    <hx-field data-test="folder" label="Folder">
      <hx-input-group>
        <hx-input-number />
        @if (ready()) {
          <input hx-input />
        }
        <button type="button">Browse</button>
      </hx-input-group>
    </hx-field>
  `,
})
class LateInputGroupHost {
  readonly ready = signal(false);
}

describe('HxField with an input group', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('wires the input of a path picker: label, description, required and invalid once touched', async () => {
    const fixture = await render(PathPickerHost);
    const { field, label, hint, error, message } = parts(fixture, 'folder');
    const input = field.querySelector('input')!;
    const others = [...field.querySelectorAll('hx-input-group, hx-input-group-addon, button')];

    expect(input.id).toMatch(/^hx-field-control-\d+$/);
    expect(label!.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(hint!.id);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(message()).toBe('');

    fixture.componentInstance.form.controls.folder.markAsTouched();
    await fixture.whenStable();

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(`${hint!.id} ${error.id}`);
    expect(message()).toBe('Choose a folder');
    for (const other of others)
      expect(other.getAttributeNames().filter((n) => /^(id$|aria-)/.test(n))).toEqual([]);

    fixture.componentInstance.form.setValue({ folder: '/tmp' });
    await fixture.whenStable();

    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBe(hint!.id);
  });

  it('follows the form of the input, not of another control of the group', async () => {
    const fixture = await render(MixedInputGroupHost);
    const field = (name: string) => parts(fixture, name).field;
    const input = (name: string) =>
      field(name).querySelector<HTMLInputElement>('hx-input-group > input[hx-input]')!;

    for (const name of ['amount', 'signal']) {
      expect(parts(fixture, name).label!.getAttribute('for')).toBe(input(name).id);
      expect(input(name).getAttribute('aria-required')).toBe('true');
      expect(input(name).getAttribute('aria-invalid')).toBeNull();
    }
    for (const other of field('amount').querySelectorAll('[type="checkbox"], .hx-select-trigger'))
      expect(other.hasAttribute('aria-required')).toBe(false);

    fixture.componentInstance.amount.markAsTouched();
    fixture.componentInstance.signup.folder().markAsTouched();
    await fixture.whenStable();

    expect(input('amount').getAttribute('aria-invalid')).toBe('true');
    expect(input('signal').getAttribute('aria-invalid')).toBe('true');
    expect(parts(fixture, 'signal').message()).toBe('Folder is required');
  });

  it('reports a group without an input[hx-input] once, and wires one that appears later', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fixture = await render(LateInputGroupHost);
    const { field, label } = parts(fixture, 'folder');

    expect(label!.hasAttribute('for')).toBe(false);
    expect(report).toHaveBeenCalledExactlyOnceWith(
      'hx-field "Folder": its hx-input-group has no input[hx-input] to wire.',
    );

    fixture.componentInstance.ready.set(true);
    await fixture.whenStable();

    const input = field.querySelector('hx-input-group > input')!;
    expect(label!.getAttribute('for')).toBe(input.id);
    expect(report).toHaveBeenCalledOnce();
  });
});

@Component({
  imports: [HxField, HxForm, HxInput, ReactiveFormsModule],
  template: `
    <form hxForm [formGroup]="form">
      <hx-field data-test="name" label="Name" error="Enter your name">
        <input hx-input formControlName="name" />
      </hx-field>
      <hx-field data-test="city" label="City" error="Enter your city">
        <input hx-input formControlName="city" />
      </hx-field>
      <button type="reset">Reset</button>
    </form>
    <hx-field data-test="outside" label="Outside" error="Enter it">
      <input hx-input [formControl]="outside" />
    </hx-field>
  `,
})
class SubmitReactiveHost {
  readonly hxForm = viewChild.required(HxForm);
  readonly form = new FormGroup({
    name: new FormControl('', Validators.required),
    city: new FormControl('Rome', Validators.required),
  });
  readonly outside = new FormControl('', Validators.required);
}

@Component({
  imports: [HxField, HxForm, HxInput, FormsModule],
  template: `
    <form hxForm>
      <hx-field data-test="name" label="Name" error="Enter your name">
        <input hx-input name="name" required [(ngModel)]="name" />
      </hx-field>
      <hx-field data-test="city" label="City" error="Enter your city">
        <input hx-input name="city" required [(ngModel)]="city" />
      </hx-field>
      <button type="reset">Reset</button>
    </form>
  `,
})
class SubmitTemplateHost {
  readonly hxForm = viewChild.required(HxForm);
  name = '';
  city = 'Rome';
}

@Component({
  imports: [HxField, HxForm, HxInput, FormField],
  template: `
    <form hxForm (submit)="$event.preventDefault()">
      <hx-field data-test="name" label="Name">
        <input hx-input [formField]="signup.name" />
      </hx-field>
      <hx-field data-test="city" label="City">
        <input hx-input [formField]="signup.city" />
      </hx-field>
      <button type="reset">Reset</button>
    </form>
  `,
})
class SubmitSignalHost {
  readonly hxForm = viewChild.required(HxForm);
  readonly model = signal({ name: '', city: 'Rome' });
  readonly signup = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name' });
    required(path.city, { message: 'Enter your city' });
  });
}

describe('HxField inside form[hxForm]', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe.each([
    ['reactive', SubmitReactiveHost],
    ['template-driven', SubmitTemplateHost],
    ['signal', SubmitSignalHost],
  ] as const)('with %s forms', (_kind, host) => {
    async function setup() {
      const fixture = await render<InstanceType<typeof host>>(host);
      const element = fixture.nativeElement as HTMLElement;
      const settle = () => fixture.whenStable();
      const submit = async () => {
        element
          .querySelector('form')!
          .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        await settle();
      };
      const leave = async (control: HTMLElement) => {
        blur(control);
        await settle();
      };
      const type = async (control: HTMLElement, value: string) => {
        (control as HTMLInputElement).value = value;
        control.dispatchEvent(new Event('input'));
        await settle();
      };
      const name = parts(fixture, 'name');
      const city = parts(fixture, 'city');
      return { fixture, element, settle, submit, leave, type, name, city };
    }

    const expectHidden = (field: ReturnType<typeof parts>) => {
      expect(field.invalid()).toBeNull();
      expect(field.message()).toBe('');
      expect(field.describedBy()).toBeNull();
      expect(field.field.classList).not.toContain('hx-field-invalid');
    };

    const expectShown = (field: ReturnType<typeof parts>, message: string) => {
      expect(field.invalid()).toBe('true');
      expect(field.message()).toBe(message);
      expect(field.describedBy()).toBe(field.error.id);
    };

    it('shows no error on a blur before the first submit', async () => {
      const { leave, name, fixture } = await setup();

      await leave(name.control);

      expect(name.invalid()).toBeNull();
      expectHidden(name);
      expect(name.field.classList).toContain('hx-field-unsubmitted');
      expect(fixture.componentInstance.hxForm().submitted()).toBe(false);
    });

    it('shows the error of every invalid field on submit', async () => {
      const { submit, type, name, city, fixture } = await setup();
      await type(city.control, '');
      expectHidden(city);

      await submit();

      expect(fixture.componentInstance.hxForm().submitted()).toBe(true);
      expectShown(name, 'Enter your name');
      expectShown(city, 'Enter your city');
      expect(name.field.classList).not.toContain('hx-field-unsubmitted');
    });

    it('shows the error of a field that turns invalid after the submit once it is left', async () => {
      const { submit, type, leave, city } = await setup();
      await submit();
      expectHidden(city);

      await type(city.control, '');
      await leave(city.control);

      expect(city.invalid()).toBe('true');
      expectShown(city, 'Enter your city');
    });

    it.each(['reset()', 'the reset event'])('hides the errors again after %s', async (way) => {
      const { submit, leave, settle, element, name, fixture } = await setup();
      await leave(name.control);
      await submit();
      expectShown(name, 'Enter your name');

      if (way === 'reset()') fixture.componentInstance.hxForm().reset();
      else element.querySelector<HTMLButtonElement>('button[type="reset"]')!.click();
      await settle();

      expect(fixture.componentInstance.hxForm().submitted()).toBe(false);
      expectHidden(name);
    });
  });

  it('leaves a field outside the form as before: the error shows once it is touched', async () => {
    const fixture = await render(SubmitReactiveHost);
    const outside = parts(fixture, 'outside');
    expect(outside.invalid()).toBeNull();

    blur(outside.control);
    await fixture.whenStable();

    expect(outside.invalid()).toBe('true');
    expect(outside.message()).toBe('Enter it');
    expect(outside.field.classList).not.toContain('hx-field-unsubmitted');
    expect(fixture.componentInstance.hxForm().submitted()).toBe(false);
  });
});
