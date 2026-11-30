import { ComponentHarness, type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HxField } from '../src/lib/field/field';
import { HxInput } from '../src/lib/input/input';
import { HxRadio } from '../src/lib/radio/radio';
import { HxFieldHarness } from './field-harness';

/** A minimal control harness, to find a harness nested in a field. */
class TestInputHarness extends ComponentHarness {
  static hostSelector = 'input[hx-input]';

  async getValue(): Promise<string> {
    return (await this.host()).getProperty<string>('value');
  }
}

class SubmitHarness extends ComponentHarness {
  static hostSelector = 'button[type="submit"]';

  async click(): Promise<void> {
    return (await this.host()).click();
  }
}

@Component({
  imports: [HxField, HxInput, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <hx-field label="Name" hint="As on your passport" error="Enter your name">
        <input hx-input formControlName="name" />
      </hx-field>
      <hx-field label="Email">
        <input hx-input formControlName="email" />
      </hx-field>
      <hx-field label="Nickname" error="Too short" />
      <button type="submit">Save</button>
    </form>
    <input hx-input id="outside" value="outside" />
  `,
})
class Host {
  readonly form = new FormGroup({
    name: new FormControl('', Validators.required),
    email: new FormControl('ada@example.com'),
  });

  submit(): void {
    this.form.markAllAsTouched();
  }
}

describe('HxFieldHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const field = (label: string | RegExp) => loader.getHarness(HxFieldHarness.with({ label }));

  it('finds fields by the label, without the required marker', async () => {
    expect(await loader.getAllHarnesses(HxFieldHarness)).toHaveLength(3);
    expect(await (await field('Name')).getHint()).toBe('As on your passport');
    expect(
      await loader.getAllHarnesses(HxFieldHarness.with({ label: /^(Name|Email)$/ })),
    ).toHaveLength(2);
    expect(await loader.getHarnessOrNull(HxFieldHarness.with({ label: 'Name *' }))).toBeNull();
  });

  it('reads the label and the hint', async () => {
    const name = await field('Name');
    expect(await name.getLabel()).toBe('Name');
    expect(await name.getHint()).toBe('As on your passport');
    expect(await (await field('Email')).getHint()).toBeNull();
  });

  it('reports whether the control is required', async () => {
    expect(await (await field('Name')).isRequired()).toBe(true);
    expect(await (await field('Email')).isRequired()).toBe(false);
  });

  it('shows the error of a form control only once it is touched', async () => {
    const name = await field('Name');
    expect(await name.getError()).toBeNull();
    expect(await name.isInvalid()).toBe(false);

    const input = (await name.getControl())!;
    await input.focus();
    await input.blur();

    expect(await name.getError()).toBe('Enter your name');
    expect(await name.isInvalid()).toBe(true);

    await input.sendKeys('Ada');
    expect(await name.getError()).toBeNull();
    expect(await name.isInvalid()).toBe(false);
  });

  it('shows the error of a form control once the form is submitted', async () => {
    const name = await field('Name');
    expect(await name.getError()).toBeNull();

    await (await loader.getHarness(SubmitHarness)).click();

    expect(await name.getError()).toBe('Enter your name');
    expect(await name.isInvalid()).toBe(true);
    expect(await (await field('Email')).getError()).toBeNull();
  });

  it('returns the control element, or null for an empty field', async () => {
    const control = await (await field('Email')).getControl();
    expect(await control?.getProperty('value')).toBe('ada@example.com');
    expect(await control?.matchesSelector('input[hx-input]')).toBe(true);
    expect(await (await field('Nickname')).getControl()).toBeNull();
  });

  it('shows a set error at once without a form, but reports no invalid control in an empty field', async () => {
    const nickname = await field('Nickname');
    expect(await nickname.getError()).toBe('Too short');
    expect(await nickname.isInvalid()).toBe(false);
  });

  it('finds a control harness inside the field only', async () => {
    const email = await field('Email');
    expect(await (await email.getHarness(TestInputHarness)).getValue()).toBe('ada@example.com');
    expect(await (await field('Nickname')).getHarnessOrNull(TestInputHarness)).toBeNull();
    await expect((await field('Nickname')).getHarness(TestInputHarness)).rejects.toThrow(
      /Failed to find element/,
    );
  });
});

@Component({
  imports: [HxField, HxRadio, ReactiveFormsModule],
  template: `
    <hx-field label="Theme" group>
      <label><input type="radio" hx-radio [formControl]="theme" value="light" /> Light</label>
    </hx-field>
  `,
})
class GroupHost {
  readonly theme = new FormControl<string | null>(null, Validators.required);
}

describe('HxFieldHarness with a group field', () => {
  it('reads the label and the state from the group element', async () => {
    const fixture = TestBed.createComponent(GroupHost);
    const field = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      HxFieldHarness.with({ label: 'Theme' }),
    );

    expect(await field.isRequired()).toBe(true);
    expect(await field.isInvalid()).toBe(false);

    fixture.componentInstance.theme.markAsTouched();

    expect(await field.isInvalid()).toBe(true);
  });
});
