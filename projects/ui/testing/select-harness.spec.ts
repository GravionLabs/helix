import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HxField } from '../src/lib/field/field';
import { HxSelect } from '../src/lib/select/select';
import { HxFieldHarness } from './field-harness';
import { HxSelectHarness } from './select-harness';

@Component({
  imports: [HxField, HxSelect, FormsModule, ReactiveFormsModule],
  template: `
    <label for="city">City</label>
    <hx-select
      inputId="city"
      placeholder="Select a city"
      optionDisabled="closed"
      showClear
      filter
      [options]="cities"
      [(ngModel)]="city"
    />
    <hx-select ariaLabel="Plan" placeholder="Select a plan" [options]="plans" [(value)]="plan" />
    <hx-select ariaLabel="Locked" disabled [options]="plans" />
    <hx-field label="Country" error="Pick a country">
      <hx-select [options]="countries" [formControl]="country" />
    </hx-field>
  `,
})
class Host {
  readonly cities = [
    { label: 'Berlin', value: 'ber' },
    { label: 'Bern', value: 'brn' },
    { label: 'Paris', value: 'par', closed: true },
  ];
  readonly plans = ['Free', 'Pro'];
  readonly countries = ['France', 'Germany'];
  city: string | null = null;
  readonly plan = signal<string | null>('Free');
  readonly country = new FormControl<string | null>(null, Validators.required);
}

describe('HxSelectHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    // jsdom has no layout: the CDK listbox scrolls the active option into view
    Element.prototype.scrollIntoView = () => {};
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const select = (label: string | RegExp) => loader.getHarness(HxSelectHarness.with({ label }));
  const texts = async (harness: HxSelectHarness) =>
    Promise.all((await harness.getOptions()).map((option) => option.getText()));

  it('finds a select by its <label for> and by its aria-label', async () => {
    expect(await (await select('City')).getPlaceholder()).toBe('Select a city');
    expect(await (await select('Plan')).getValueText()).toBe('Free');
    expect(await (await select(/^Count/)).getLabel()).toBe('Country');
    expect(await loader.getHarnessOrNull(HxSelectHarness.with({ label: 'Town' }))).toBeNull();
  });

  it('finds a select by its shown placeholder', async () => {
    const city = await loader.getHarness(HxSelectHarness.with({ placeholder: 'Select a city' }));
    expect(await city.getLabel()).toBe('City');
    expect(
      await loader.getHarnessOrNull(HxSelectHarness.with({ placeholder: 'Select a plan' })),
    ).toBeNull();
  });

  it('reads the placeholder and the value text', async () => {
    const city = await select('City');
    expect(await city.getValueText()).toBe('');
    expect(await city.getPlaceholder()).toBe('Select a city');

    const plan = await select('Plan');
    expect(await plan.getPlaceholder()).toBe('');
  });

  it('opens and closes the panel', async () => {
    const city = await select('City');
    expect(await city.isOpen()).toBe(false);

    await city.open();
    await city.open();
    expect(await city.isOpen()).toBe(true);

    await city.close();
    expect(await city.isOpen()).toBe(false);
    await city.close();
    expect(await city.isOpen()).toBe(false);
  });

  it('lists the options with their selected and disabled state, opening the panel', async () => {
    fixture.componentInstance.plan.set('Pro');
    const plan = await select('Plan');
    const options = await plan.getOptions();

    expect(await plan.isOpen()).toBe(true);
    expect(await Promise.all(options.map((o) => o.getText()))).toEqual(['Free', 'Pro']);
    expect(await Promise.all(options.map((o) => o.isSelected()))).toEqual([false, true]);

    await plan.close();
    const city = await select('City');
    const [paris] = await city.getOptions({ text: 'Paris' });
    expect(await paris.isDisabled()).toBe(true);
    const [berlin] = await city.getOptions({ text: /lin$/ });
    expect(await berlin.isDisabled()).toBe(false);
    expect(await city.getOptions({ text: 'Rome' })).toEqual([]);
  });

  it('reads the options of its own panel while another select is open', async () => {
    const city = await select('City');
    const plan = await select('Plan');
    await city.open();

    expect(await texts(plan)).toEqual(['Free', 'Pro']);
    expect(await texts(city)).toEqual(['Berlin', 'Bern', 'Paris']);
  });

  it('selects an option and changes the ngModel value', async () => {
    const city = await select('City');
    await city.selectOption('Bern');

    expect(fixture.componentInstance.city).toBe('brn');
    expect(await city.getValueText()).toBe('Bern');
    expect(await city.isOpen()).toBe(false);
  });

  it('selects an option by a pattern and changes a bound signal', async () => {
    await (await select('Plan')).selectOption(/^Pr/);
    expect(fixture.componentInstance.plan()).toBe('Pro');
  });

  it('selects an option by clicking its harness', async () => {
    const [berlin] = await (await select('City')).getOptions({ text: 'Berlin' });
    await berlin.click();
    expect(fixture.componentInstance.city).toBe('ber');
  });

  it('rejects an unknown or disabled option', async () => {
    const city = await select('City');
    await expect(city.selectOption('Rome')).rejects.toThrow(/no option matches Rome/);
    await expect(city.selectOption('Paris')).rejects.toThrow(/Paris is disabled/);
    expect(fixture.componentInstance.city).toBeNull();
  });

  it('filters the options, replacing the previous query', async () => {
    const city = await select('City');
    await city.filter('berl');
    expect(await texts(city)).toEqual(['Berlin']);

    await city.filter('par');
    expect(await texts(city)).toEqual(['Paris']);

    await city.filter('');
    expect(await texts(city)).toEqual(['Berlin', 'Bern', 'Paris']);
  });

  it('rejects filtering a select without a filter field', async () => {
    await expect((await select('Plan')).filter('Pro')).rejects.toThrow(/no filter field/);
    await expect((await select('Locked')).filter('Pro')).rejects.toThrow(/no filter field/);
  });

  it('clears the value, and does nothing without a clear button', async () => {
    const city = await select('City');
    await city.selectOption('Berlin');
    await city.clear();

    expect(fixture.componentInstance.city).toBeNull();
    expect(await city.getValueText()).toBe('');

    const plan = await select('Plan');
    await plan.clear();
    expect(await plan.getValueText()).toBe('Free');
  });

  it('reports a disabled select, which does not open', async () => {
    const locked = await select('Locked');
    expect(await locked.isDisabled()).toBe(true);
    expect(await (await select('City')).isDisabled()).toBe(false);

    await locked.open();
    expect(await locked.isOpen()).toBe(false);
    expect(await locked.getOptions()).toEqual([]);
  });

  it('reports invalid and required, once touched through focus and blur', async () => {
    const country = await select('Country');
    expect(await country.isRequired()).toBe(true);
    expect(await country.isInvalid()).toBe(false);

    await country.focus();
    await country.blur();
    expect(await country.isInvalid()).toBe(true);

    await country.selectOption('France');
    expect(await country.isInvalid()).toBe(false);
    expect(await (await select('City')).isRequired()).toBe(false);
  });

  it('is found inside an hx-field', async () => {
    const field = await loader.getHarness(HxFieldHarness.with({ label: 'Country' }));
    const country = await field.getHarness(HxSelectHarness);
    await country.selectOption('Germany');

    expect(fixture.componentInstance.country.value).toBe('Germany');
  });
});
