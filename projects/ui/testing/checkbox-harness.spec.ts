import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HxCheckbox } from '../src/lib/checkbox/checkbox';
import { HxField } from '../src/lib/field/field';
import { HxSwitch } from '../src/lib/switch/switch';
import { HxCheckboxHarness } from './checkbox-harness';

@Component({
  imports: [HxCheckbox, HxField, HxSwitch, FormsModule, ReactiveFormsModule],
  template: `
    <input type="checkbox" hx-checkbox aria-label="By aria" [formControl]="reactive" />
    <input type="checkbox" hx-checkbox id="by-for" [(ngModel)]="model" />
    <label for="by-for">By for</label>
    <label><input type="checkbox" hx-checkbox /> By wrapping</label>
    <label for="precedence">From for</label>
    <input type="checkbox" hx-checkbox id="precedence" aria-label="From aria" />
    <label>Wrapped <input type="checkbox" hx-checkbox id="both" /></label>
    <label for="both">Pointed at</label>
    <hx-field label="In a field" error="Please accept">
      <input type="checkbox" hx-checkbox [formControl]="required" />
    </hx-field>
    <input type="checkbox" hx-checkbox aria-label="Locked" disabled />
    <fieldset disabled>
      <input type="checkbox" hx-checkbox aria-label="In a disabled fieldset" />
    </fieldset>
    <input type="checkbox" hx-checkbox />
    <input type="checkbox" hx-switch aria-label="Other kind" />
  `,
})
class Host {
  readonly reactive = new FormControl(false, { nonNullable: true });
  readonly required = new FormControl(false, Validators.requiredTrue);
  model = true;
}

describe('HxCheckboxHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const find = (label: string | RegExp) => loader.getHarness(HxCheckboxHarness.with({ label }));
  const labels = async (harnesses: HxCheckboxHarness[]) =>
    Promise.all(harnesses.map((harness) => harness.getLabel()));

  it('reads the name from aria-label, label[for] and a wrapping label', async () => {
    expect(await (await find('By aria')).getLabel()).toBe('By aria');
    expect(await (await find('By for')).getLabel()).toBe('By for');
    expect(await (await find('By wrapping')).getLabel()).toBe('By wrapping');
    expect(await (await find('In a field')).getLabel()).toBe('In a field');
  });

  it('prefers aria-label over label[for], and label[for] over a wrapping label', async () => {
    expect(await (await find('From aria')).getLabel()).toBe('From aria');
    expect(await loader.getHarnessOrNull(HxCheckboxHarness.with({ label: 'From for' }))).toBeNull();
    expect(await (await find('Pointed at')).getLabel()).toBe('Pointed at');
    expect(await loader.getHarnessOrNull(HxCheckboxHarness.with({ label: 'Wrapped' }))).toBeNull();
  });

  it('returns null for an input without a name', async () => {
    const all = await loader.getAllHarnesses(HxCheckboxHarness);
    expect(await all.at(-1)!.getLabel()).toBeNull();
  });

  it('filters by a label pattern', async () => {
    const found = await loader.getAllHarnesses(HxCheckboxHarness.with({ label: /^By / }));
    expect(await labels(found)).toEqual(['By aria', 'By for', 'By wrapping']);
  });

  it('does not match an input[hx-switch]', async () => {
    expect(
      await loader.getHarnessOrNull(HxCheckboxHarness.with({ label: 'Other kind' })),
    ).toBeNull();
  });

  it('filters by checked and by disabled', async () => {
    const checked = await loader.getAllHarnesses(HxCheckboxHarness.with({ checked: true }));
    expect(await labels(checked)).toEqual(['By for']);
    expect(
      await loader.getHarnessOrNull(HxCheckboxHarness.with({ label: 'By for', checked: false })),
    ).toBeNull();

    const disabled = await loader.getAllHarnesses(HxCheckboxHarness.with({ disabled: true }));
    expect(await labels(disabled)).toEqual(['Locked', 'In a disabled fieldset']);
    expect(
      await loader.getHarnessOrNull(HxCheckboxHarness.with({ label: 'Locked', disabled: false })),
    ).toBeNull();
  });

  it('toggles, checks and unchecks the value of a reactive form control', async () => {
    const harness = await find('By aria');
    const { reactive } = fixture.componentInstance;

    await harness.toggle();
    expect(reactive.value).toBe(true);
    expect(await harness.isChecked()).toBe(true);

    await harness.check();
    expect(reactive.value).toBe(true);

    await harness.uncheck();
    expect(reactive.value).toBe(false);
    await harness.uncheck();
    expect(reactive.value).toBe(false);

    await harness.check();
    expect(reactive.value).toBe(true);
  });

  it('changes an ngModel value', async () => {
    const harness = await find('By for');

    await harness.uncheck();
    expect(fixture.componentInstance.model).toBe(false);

    await harness.toggle();
    expect(fixture.componentInstance.model).toBe(true);
  });

  it('does not change a disabled checkbox', async () => {
    for (const label of ['Locked', 'In a disabled fieldset']) {
      const harness = await find(label);
      expect(await harness.isDisabled()).toBe(true);

      await harness.toggle();
      await harness.check();

      expect(await harness.isChecked()).toBe(false);
    }
    expect(await (await find('By aria')).isDisabled()).toBe(false);
  });

  it('follows a form control that is disabled in code', async () => {
    const harness = await find('By aria');
    fixture.componentInstance.reactive.disable();

    expect(await harness.isDisabled()).toBe(true);
  });

  it('reads required and invalid', async () => {
    const harness = await find('In a field');
    expect(await harness.isRequired()).toBe(true);
    expect(await harness.isInvalid()).toBe(false);

    await harness.focus();
    await harness.blur();
    expect(await harness.isInvalid()).toBe(true);

    await harness.check();
    expect(await harness.isInvalid()).toBe(false);

    const optional = await find('By aria');
    expect(await optional.isRequired()).toBe(false);
    expect(await optional.isInvalid()).toBe(false);
  });

  it('focuses and blurs the input', async () => {
    const harness = await find('By aria');
    const input = (fixture.nativeElement as HTMLElement).querySelector('input');

    await harness.focus();
    expect(document.activeElement).toBe(input);

    await harness.blur();
    expect(document.activeElement).not.toBe(input);
  });

  it('reads the indeterminate state until a click ends it', async () => {
    const harness = await find('By aria');
    expect(await harness.isIndeterminate()).toBe(false);

    const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    input.indeterminate = true;
    expect(await harness.isIndeterminate()).toBe(true);

    await harness.toggle();
    expect(await harness.isIndeterminate()).toBe(false);
    expect(fixture.componentInstance.reactive.value).toBe(true);
  });
});
