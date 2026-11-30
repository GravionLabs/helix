import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { HxSelectButton, HxSelectButtonOption } from '../src/lib/select-button/select-button';
import { HxSelectButtonHarness } from './select-button-harness';

@Component({
  imports: [HxSelectButton, HxSelectButtonOption, FormsModule],
  template: `
    <hx-select-button ariaLabel="Size" optionDisabled="sold" [options]="sizes" [(ngModel)]="size" />
    <hx-select-button ariaLabel="Toppings" multiple [options]="toppings" [(value)]="chosen" />
    <hx-select-button ariaLabel="Alignment" [options]="alignments" [(value)]="alignment">
      <ng-template hxSelectButtonOption><svg aria-hidden="true"></svg></ng-template>
    </hx-select-button>
    <hx-select-button ariaLabel="Locked" disabled [options]="toppings" multiple />
  `,
})
class Host {
  readonly sizes = [
    { label: 'Small', value: 's' },
    { label: 'Medium', value: 'm' },
    { label: 'Large', value: 'l', sold: true },
  ];
  readonly toppings = ['Cheese', 'Olives', 'Basil'];
  readonly alignments = [
    { label: 'Align left', value: 'left' },
    { label: 'Align right', value: 'right' },
  ];
  size: string | null = 's';
  readonly chosen = signal<unknown>(['Olives']);
  readonly alignment = signal<unknown>('left');
}

describe('HxSelectButtonHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const group = (label: string | RegExp) =>
    loader.getHarness(HxSelectButtonHarness.with({ label }));

  it('finds a group by its aria-label', async () => {
    expect(await (await group('Size')).getOptions()).toEqual(['Small', 'Medium', 'Large']);
    expect(await (await group(/^Top/)).getOptions()).toEqual(['Cheese', 'Olives', 'Basil']);
    expect(
      await loader.getHarnessOrNull(HxSelectButtonHarness.with({ label: 'Colour' })),
    ).toBeNull();
  });

  it('reads the selected options', async () => {
    expect(await (await group('Size')).getSelected()).toEqual(['Small']);
    expect(await (await group('Toppings')).getSelected()).toEqual(['Olives']);
    expect(await (await group('Locked')).getSelected()).toEqual([]);
  });

  it('selects an option of a single choice, changing the ngModel value', async () => {
    const size = await group('Size');
    await size.select('Medium');

    expect(fixture.componentInstance.size).toBe('m');
    expect(await size.getSelected()).toEqual(['Medium']);

    await size.select('Medium');
    expect(fixture.componentInstance.size).toBeNull();
    expect(await size.getSelected()).toEqual([]);
  });

  it('toggles options of a multiple choice, changing the bound signal', async () => {
    const toppings = await group('Toppings');
    await toppings.select(/^Bas/);

    expect(fixture.componentInstance.chosen()).toEqual(['Olives', 'Basil']);
    expect(await toppings.getSelected()).toEqual(['Olives', 'Basil']);

    await toppings.select('Olives');
    expect(fixture.componentInstance.chosen()).toEqual(['Basil']);
    expect(await toppings.getSelected()).toEqual(['Basil']);
  });

  it('finds an option that has an aria-label and no text', async () => {
    const alignment = await group('Alignment');
    expect(await alignment.getOptions()).toEqual(['Align left', 'Align right']);

    await alignment.select('Align right');

    expect(fixture.componentInstance.alignment()).toBe('right');
    expect(await alignment.getSelected()).toEqual(['Align right']);
  });

  it('reports disabled options and a disabled control', async () => {
    const size = await group('Size');
    expect(await size.isOptionDisabled('Large')).toBe(true);
    expect(await size.isOptionDisabled('Small')).toBe(false);
    expect(await size.isDisabled()).toBe(false);

    const locked = await group('Locked');
    expect(await locked.isDisabled()).toBe(true);
    expect(await locked.isOptionDisabled('Cheese')).toBe(true);
  });

  it('rejects an unknown or disabled option', async () => {
    const size = await group('Size');
    await expect(size.select('Huge')).rejects.toThrow(/no option matches Huge/);
    await expect(size.isOptionDisabled('Huge')).rejects.toThrow(/no option matches Huge/);
    await expect(size.select('Large')).rejects.toThrow(/Large is disabled/);
    await expect((await group('Locked')).select('Basil')).rejects.toThrow(/Basil is disabled/);
    expect(fixture.componentInstance.size).toBe('s');
  });
});
