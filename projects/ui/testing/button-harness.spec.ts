import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxButton } from '../src/lib/button/button';
import { HxButtonHarness } from './button-harness';

@Component({
  imports: [HxButton],
  template: `
    <button hx-button (click)="saved.set(saved() + 1)">
      <svg aria-hidden="true"></svg>
      Save
    </button>
    <button hx-button iconOnly aria-label="Add" (click)="added.set(added() + 1)">+</button>
    <button hx-button disabled (click)="removed.set(removed() + 1)">Delete</button>
    <button hx-button [loading]="true" (click)="removed.set(removed() + 1)">Publish</button>
    <a hx-button href="#docs">Docs</a>
    <a hx-button aria-disabled="true" (click)="removed.set(removed() + 1)">Archive</a>
    <button>Plain</button>
  `,
})
class Host {
  readonly saved = signal(0);
  readonly added = signal(0);
  readonly removed = signal(0);
}

describe('HxButtonHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const button = (text: string | RegExp) => loader.getHarness(HxButtonHarness.with({ text }));
  const names = async (buttons: HxButtonHarness[]) =>
    Promise.all(buttons.map((harness) => harness.getText()));

  it('finds Helix buttons and anchors only', async () => {
    expect(await names(await loader.getAllHarnesses(HxButtonHarness))).toEqual([
      'Save',
      'Add',
      'Delete',
      'Publish',
      'Docs',
      'Archive',
    ]);
  });

  it('filters by the trimmed text, the aria-label and a pattern', async () => {
    expect(await (await button('Save')).getText()).toBe('Save');
    expect(await (await button('Add')).getText()).toBe('Add');
    expect(await (await button(/^Doc/)).getText()).toBe('Docs');
    // the aria-label wins over the text
    expect(await loader.getHarnessOrNull(HxButtonHarness.with({ text: '+' }))).toBeNull();
    expect(await loader.getHarnessOrNull(HxButtonHarness.with({ text: 'Sav' }))).toBeNull();
  });

  it('filters by the disabled state', async () => {
    const disabled = await loader.getAllHarnesses(HxButtonHarness.with({ disabled: true }));
    const enabled = await loader.getAllHarnesses(HxButtonHarness.with({ disabled: false }));

    expect(await names(disabled)).toEqual(['Delete', 'Archive']);
    expect(await names(enabled)).toEqual(['Save', 'Add', 'Publish', 'Docs']);
  });

  it('reads the disabled state of a button and an anchor', async () => {
    expect(await (await button('Delete')).isDisabled()).toBe(true);
    expect(await (await button('Archive')).isDisabled()).toBe(true);
    expect(await (await button('Docs')).isDisabled()).toBe(false);
  });

  it('clicks a button, changing the bound value', async () => {
    await (await button('Save')).click();
    await (await button('Add')).click();
    await (await button('Add')).click();

    expect(fixture.componentInstance.saved()).toBe(1);
    expect(fixture.componentInstance.added()).toBe(2);
  });

  it('does nothing on a click on a disabled or loading button', async () => {
    await (await button('Delete')).click();
    await (await button('Archive')).click();
    await (await button('Publish')).click();

    expect(fixture.componentInstance.removed()).toBe(0);
  });

  it('focuses a button', async () => {
    await (await button('Save')).focus();
    expect(document.activeElement?.textContent?.trim()).toBe('Save');
  });
});
