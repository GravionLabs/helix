import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { HxChipsInput } from '../src/lib/chips-input/chips-input';
import { HxField } from '../src/lib/field/field';
import { HxChipsInputHarness } from './chips-input-harness';

@Component({
  imports: [HxChipsInput, HxField, ReactiveFormsModule],
  template: `
    <hx-field label="Tags">
      <hx-chips-input [formControl]="tags" [suggestions]="['north', 'south']" />
    </hx-field>
    <hx-chips-input ariaLabel="Locked" readonly [value]="['fixed']" />
    <hx-chips-input ariaLabel="Off" disabled [value]="['fixed']" />
  `,
})
class Host {
  readonly tags = new FormControl<string[]>([], Validators.required);
}

describe('HxChipsInputHarness', () => {
  let loader: HarnessLoader;
  let host: Host;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const chips = (label: string) => loader.getHarness(HxChipsInputHarness.with({ label }));

  it('adds and removes entries and reads the announcement', async () => {
    const tags = await chips('Tags');
    await tags.add('red');
    await tags.type('green,bl');

    expect(await tags.getEntries()).toEqual(['red', 'green']);
    expect(await tags.getText()).toBe('bl');
    await tags.blur();
    expect(host.tags.value).toEqual(['red', 'green', 'bl']);

    await tags.remove('green');
    expect(await tags.getEntries()).toEqual(['red', 'bl']);
    expect(await tags.getAnnouncement()).toBe('green removed');
    await expect(tags.remove('nope')).rejects.toThrow('no entry matches');
  });

  it('lists and selects suggestions', async () => {
    const tags = await chips('Tags');
    expect(await tags.getSuggestions()).toEqual([]);
    await tags.type('th');
    expect(await tags.getSuggestions()).toEqual(['north', 'south']);

    await tags.selectSuggestion('south');
    expect(await tags.getEntries()).toEqual(['south']);
    await expect(tags.selectSuggestion('south')).rejects.toThrow('no suggestion matches');
  });

  it('reads the states', async () => {
    const tags = await chips('Tags');
    expect(await tags.isRequired()).toBe(true);
    expect(await tags.isInvalid()).toBe(false);
    await tags.focus();
    await tags.blur();
    expect(await tags.isInvalid()).toBe(true);

    const locked = await chips('Locked');
    expect(await locked.isReadonly()).toBe(true);
    await expect(locked.remove('fixed')).rejects.toThrow('cannot be removed');
    const off = await chips('Off');
    expect(await off.isDisabled()).toBe(true);
    await expect(off.remove('fixed')).rejects.toThrow('cannot be removed');
  });
});
