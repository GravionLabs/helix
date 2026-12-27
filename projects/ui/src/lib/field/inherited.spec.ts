import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { HxCheckbox } from '../checkbox/checkbox';
import { HxChipsInput } from '../chips-input/chips-input';
import { HxInput } from '../input/input';
import { HxInputNumber } from '../input-number/input-number';
import { HxRadio } from '../radio/radio';
import { HxSelect } from '../select/select';
import { HxTimePicker } from '../time-picker/time-picker';
import { HxField, type HxInheritedValue } from './field';

const INHERITED: HxInheritedValue = { value: '10', source: 'default' };

const CONTROLS = ['text', 'number', 'select', 'time', 'chips', 'check'] as const;
type Name = (typeof CONTROLS)[number];

/** The focusable element of each control. */
const TARGETS: Record<Name, string> = {
  text: 'input',
  number: 'input',
  select: '.hx-select-trigger',
  time: '.hx-time-picker-input',
  chips: '.hx-chips-input-field',
  check: 'input',
};

const EMPTY = { text: '', number: null, select: null, time: null, chips: [], check: null };
const OWN = {
  text: 'mine',
  number: 3,
  select: 'Oslo',
  time: new Date(2026, 0, 1, 8, 30),
  chips: ['a'],
  check: false,
};

const IMPORTS = [HxField, HxInput, HxInputNumber, HxSelect, HxTimePicker, HxChipsInput, HxCheckbox];

@Component({
  imports: [...IMPORTS, ReactiveFormsModule],
  template: `<form [formGroup]="form">
  <hx-field data-test="text" label="Text" hint="Help" [inherited]="inherited()">
    <input hx-input formControlName="text" />
  </hx-field>
  <hx-field data-test="number" label="Number" hint="Help" [inherited]="inherited()">
    <hx-input-number formControlName="number" />
  </hx-field>
  <hx-field data-test="select" label="Select" hint="Help" [inherited]="inherited()">
    <hx-select [options]="['Rome', 'Oslo']" formControlName="select" />
  </hx-field>
  <hx-field data-test="time" label="Time" hint="Help" [inherited]="inherited()">
    <hx-time-picker formControlName="time" />
  </hx-field>
  <hx-field data-test="chips" label="Chips" hint="Help" [inherited]="inherited()">
    <hx-chips-input formControlName="chips" />
  </hx-field>
  <hx-field data-test="check" label="Check" hint="Help" [inherited]="inherited()">
    <input type="checkbox" hx-checkbox formControlName="check" />
  </hx-field>
</form>`,
})
class ReactiveHost {
  readonly inherited = signal<HxInheritedValue | null>(INHERITED);
  readonly form = new FormGroup({
    text: new FormControl<string | null>(''),
    number: new FormControl<number | null>(null),
    select: new FormControl<string | null>(null),
    time: new FormControl<Date | null>(null),
    chips: new FormControl<string[]>([]),
    check: new FormControl<boolean | null>(null),
  });
}

@Component({
  imports: [...IMPORTS, FormsModule],
  template: `
  <hx-field data-test="text" label="Text" hint="Help" [inherited]="inherited()">
    <input hx-input [(ngModel)]="model.text" />
  </hx-field>
  <hx-field data-test="number" label="Number" hint="Help" [inherited]="inherited()">
    <hx-input-number [(ngModel)]="model.number" />
  </hx-field>
  <hx-field data-test="select" label="Select" hint="Help" [inherited]="inherited()">
    <hx-select [options]="['Rome', 'Oslo']" [(ngModel)]="model.select" />
  </hx-field>
  <hx-field data-test="time" label="Time" hint="Help" [inherited]="inherited()">
    <hx-time-picker [(ngModel)]="model.time" />
  </hx-field>
  <hx-field data-test="chips" label="Chips" hint="Help" [inherited]="inherited()">
    <hx-chips-input [(ngModel)]="model.chips" />
  </hx-field>
  <hx-field data-test="check" label="Check" hint="Help" [inherited]="inherited()">
    <input type="checkbox" hx-checkbox [(ngModel)]="model.check" />
  </hx-field>
`,
})
class TemplateHost {
  readonly inherited = signal<HxInheritedValue | null>(INHERITED);
  readonly model: Record<Name, any> = { ...OWN };
}

@Component({
  imports: [...IMPORTS, FormField],
  template: `
  <hx-field data-test="text" label="Text" hint="Help" [inherited]="inherited()">
    <input hx-input [formField]="signals.text" />
  </hx-field>
  <hx-field data-test="number" label="Number" hint="Help" [inherited]="inherited()">
    <hx-input-number [formField]="signals.number" />
  </hx-field>
  <hx-field data-test="select" label="Select" hint="Help" [inherited]="inherited()">
    <hx-select [options]="['Rome', 'Oslo']" [formField]="signals.select" />
  </hx-field>
  <hx-field data-test="time" label="Time" hint="Help" [inherited]="inherited()">
    <hx-time-picker [formField]="signals.time" />
  </hx-field>
  <hx-field data-test="chips" label="Chips" hint="Help" [inherited]="inherited()">
    <hx-chips-input [formField]="signals.chips" />
  </hx-field>
  <hx-field data-test="check" label="Check" hint="Help" [inherited]="inherited()">
    <input type="checkbox" hx-checkbox [formField]="$any(signals.check)" />
  </hx-field>
`,
})
class SignalHost {
  readonly inherited = signal<HxInheritedValue | null>(INHERITED);
  readonly model = signal({
    text: '',
    number: null as number | null,
    select: null as string | null,
    time: null as Date | null,
    chips: [] as string[],
    check: null as boolean | null,
  });
  readonly signals = form(this.model);
}

async function render<T>(host: new () => T) {
  const fixture = TestBed.createComponent(host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  return fixture;
}

function parts(fixture: { nativeElement: unknown }, name: string) {
  const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
    `[data-test="${name}"]`,
  )!;
  const target = () => field.querySelector<HTMLElement>(TARGETS[name as Name])!;
  const state = () => field.querySelector('.hx-field-inherited-state');
  return {
    field,
    target,
    state,
    text: () => state()?.textContent?.trim() ?? null,
    reset: () => field.querySelector<HTMLButtonElement>('.hx-field-reset'),
    describedBy: () => (target().getAttribute('aria-describedby') ?? '').split(' '),
  };
}

describe('HxField with an inherited value', () => {
  afterEach(() => document.body.replaceChildren());

  it.each(CONTROLS)('says which value holds while the %s control is empty', async (name) => {
    const { text, reset, state, describedBy, field } = parts(await render(ReactiveHost), name);

    expect(text()).toBe('In force: 10 (default)');
    expect(reset()).toBeNull();
    // the stylesheet puts source and reset beside a checkbox label below this class
    expect(field.classList).toContain('hx-field-has-inherited');
    expect(describedBy()).toEqual([state()!.id, field.querySelector('.hx-field-hint')!.id]);
  });

  it.each(CONTROLS)('marks the %s control with an own value and offers the reset', async (name) => {
    const fixture = await render(ReactiveHost);
    fixture.componentInstance.form.controls[name].setValue(OWN[name] as never);
    await fixture.whenStable();
    const { text, reset, state, describedBy } = parts(fixture, name);

    expect(text()).toBe('Overridden, instead of 10 (default)');
    expect(reset()!.textContent!.trim()).toBe('Reset');
    expect(reset()!.getAttribute('aria-label')).toBe('Reset to 10 (default)');
    expect(reset()!.type).toBe('button');
    expect(describedBy()).toContain(state()!.id);
  });

  it.each(CONTROLS)('resets the %s control of a reactive form', async (name) => {
    const fixture = await render(ReactiveHost);
    const control = fixture.componentInstance.form.controls[name];
    control.setValue(OWN[name] as never);
    await fixture.whenStable();
    const { text, reset, target } = parts(fixture, name);

    reset()!.click();
    await fixture.whenStable();

    expect(control.value).toEqual(EMPTY[name]);
    expect(control.dirty).toBe(true);
    expect(document.activeElement).toBe(target());
    expect(text()).toBe('In force: 10 (default)');
    expect(reset()).toBeNull();
  });

  it.each(CONTROLS)('resets the %s control of a template-driven form', async (name) => {
    const fixture = await render(TemplateHost);
    const { field, reset, target } = parts(fixture, name);

    reset()!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.model[name]).toEqual(EMPTY[name]);
    expect(field.querySelector('.ng-dirty')).not.toBeNull();
    expect(document.activeElement).toBe(target());
    expect(reset()).toBeNull();
  });

  it.each(CONTROLS)('resets the %s control of a signal form', async (name) => {
    const fixture = await render(SignalHost);
    const host = fixture.componentInstance;
    host.model.update((model) => ({ ...model, [name]: OWN[name] }));
    await fixture.whenStable();
    const { text, reset, target } = parts(fixture, name);
    expect(text()).toBe('Overridden, instead of 10 (default)');

    reset()!.click();
    await fixture.whenStable();

    expect(host.model()[name]).toEqual(EMPTY[name]);
    expect(host.signals[name]().dirty()).toBe(true);
    expect(document.activeElement).toBe(target());
    expect(reset()).toBeNull();
  });

  it('empties the text of the controls it resets', async () => {
    const fixture = await render(TemplateHost);

    for (const name of CONTROLS) parts(fixture, name).reset()!.click();
    await fixture.whenStable();

    for (const name of ['text', 'number', 'time', 'chips'] as const)
      expect((parts(fixture, name).target() as HTMLInputElement).value).toBe('');
    expect(parts(fixture, 'chips').field.querySelector('hx-chip')).toBeNull();
    expect((parts(fixture, 'check').target() as HTMLInputElement).checked).toBe(false);
  });

  it('follows what the user types', async () => {
    const fixture = await render(ReactiveHost);
    const { text, target } = parts(fixture, 'text');
    const input = target() as HTMLInputElement;

    for (const [value, expected] of [
      ['a', 'Overridden, instead of 10 (default)'],
      ['', 'In force: 10 (default)'],
    ]) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(text()).toBe(expected);
    }
  });

  it('offers no reset while the control is disabled or read-only', async () => {
    const fixture = await render(ReactiveHost);
    const { controls } = fixture.componentInstance.form;
    controls.number.setValue(3);
    controls.text.setValue('mine');
    controls.number.disable();
    (parts(fixture, 'text').target() as HTMLInputElement).readOnly = true;
    await fixture.whenStable();

    expect(parts(fixture, 'number').reset()).toBeNull();
    expect(parts(fixture, 'text').reset()).toBeNull();
    expect(parts(fixture, 'number').text()).toBe('Overridden, instead of 10 (default)');

    controls.number.enable();
    await fixture.whenStable();

    expect(parts(fixture, 'number').reset()).not.toBeNull();
  });

  it.each(CONTROLS)('is as before for the %s control without `inherited`', async (name) => {
    const fixture = await render(ReactiveHost);
    fixture.componentInstance.form.controls[name].setValue(OWN[name] as never);
    fixture.componentInstance.inherited.set(null);
    await fixture.whenStable();
    const { field, state, reset, describedBy } = parts(fixture, name);

    expect(state()).toBeNull();
    expect(reset()).toBeNull();
    expect(field.querySelector('.hx-field-inherited')).toBeNull();
    expect(field.classList).not.toContain('hx-field-has-inherited');
    expect(describedBy()).toEqual([field.querySelector('.hx-field-hint')!.id]);
  });

  it('takes its texts from the app, and a value with `$` or `{1}` as it is', async () => {
    @Component({
      imports: [HxField, HxInput, ReactiveFormsModule],
      template: `
        <hx-field
          data-test="text"
          label="Text"
          [inherited]="{ value: '$& {1}', source: 'Standard' }"
          inheritedMessage="Es gilt {0} ({1})"
          overriddenMessage="Überschrieben ({1}: {0})"
          resetLabel="Zurücksetzen"
          resetNameTemplate="Zurücksetzen auf {0}"
        >
          <input hx-input [formControl]="control" />
        </hx-field>
      `,
    })
    class Host {
      readonly control = new FormControl('');
    }
    const fixture = await render(Host);
    const { text, reset } = parts(fixture, 'text');
    expect(text()).toBe('Es gilt $& {1} (Standard)');

    fixture.componentInstance.control.setValue('x');
    await fixture.whenStable();

    expect(text()).toBe('Überschrieben (Standard: $& {1})');
    expect(reset()!.textContent!.trim()).toBe('Zurücksetzen');
    expect(reset()!.getAttribute('aria-label')).toBe('Zurücksetzen auf $& {1}');
  });

  it('says nothing about a control without a form', async () => {
    @Component({
      imports: [HxField, HxInput],
      template: `<hx-field data-test="text" label="Text" [inherited]="{ value: '1', source: 's' }">
        <input hx-input />
      </hx-field>`,
    })
    class Host {}
    const { state, target } = parts(await render(Host), 'text');

    expect(state()).toBeNull();
    expect(target().getAttribute('aria-describedby')).toBeNull();
  });

  it('resets the radios of a group and focuses the first', async () => {
    @Component({
      imports: [HxField, HxRadio, ReactiveFormsModule],
      template: `<hx-field data-test="text" label="Theme" group [inherited]="inherited">
        <input type="radio" hx-radio [formControl]="control" value="light" aria-label="Light" />
        <input type="radio" hx-radio [formControl]="control" value="dark" aria-label="Dark" />
      </hx-field>`,
    })
    class Host {
      readonly inherited = INHERITED;
      readonly control = new FormControl<string | null>('dark');
    }
    const fixture = await render(Host);
    const { field, reset, state } = parts(fixture, 'text');
    expect(field.querySelector('[role="radiogroup"]')!.getAttribute('aria-describedby')).toBe(
      state()!.id,
    );

    reset()!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBeNull();
    expect(document.activeElement).toBe(field.querySelector('input'));
  });
});
