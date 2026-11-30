import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { HxToggleButton, HxToggleButtonIcon } from '../src/lib/toggle-button/toggle-button';
import { HxToggleButtonHarness } from './toggle-button-harness';

@Component({
  imports: [HxToggleButton, HxToggleButtonIcon, FormsModule],
  template: `
    <hx-toggle-button onLabel="Subscribed" offLabel="Subscribe" [(ngModel)]="subscribed" />
    <hx-toggle-button ariaLabel="Bold" onLabel="" offLabel="" [(value)]="bold">
      <svg hxIcon></svg>
    </hx-toggle-button>
    <hx-toggle-button ariaLabel="Locked" disabled [(value)]="locked" />
  `,
})
class Host {
  subscribed = false;
  readonly bold = signal(true);
  readonly locked = signal(false);
}

describe('HxToggleButtonHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const toggle = (label: string | RegExp) =>
    loader.getHarness(HxToggleButtonHarness.with({ label }));

  it('finds a toggle button by its text and by its aria-label', async () => {
    expect(await (await toggle('Subscribe')).getLabel()).toBe('Subscribe');
    expect(await (await toggle('Bold')).getLabel()).toBe('Bold');
    expect(await (await toggle(/^Lock/)).getLabel()).toBe('Locked');
    expect(
      await loader.getHarnessOrNull(HxToggleButtonHarness.with({ label: 'Italic' })),
    ).toBeNull();
  });

  it('reads the pressed state', async () => {
    expect(await (await toggle('Subscribe')).isPressed()).toBe(false);
    expect(await (await toggle('Bold')).isPressed()).toBe(true);
  });

  it('toggles, changing the ngModel value and the label of the state', async () => {
    const subscribe = await toggle('Subscribe');
    await subscribe.toggle();

    expect(fixture.componentInstance.subscribed).toBe(true);
    expect(await subscribe.isPressed()).toBe(true);
    expect(await subscribe.getLabel()).toBe('Subscribed');

    await subscribe.toggle();
    expect(fixture.componentInstance.subscribed).toBe(false);
    expect(await subscribe.isPressed()).toBe(false);
  });

  it('toggles an icon-only button, changing the bound signal', async () => {
    await (await toggle('Bold')).toggle();
    expect(fixture.componentInstance.bold()).toBe(false);
  });

  it('reports a disabled button, which does not toggle', async () => {
    const locked = await toggle('Locked');
    expect(await locked.isDisabled()).toBe(true);
    expect(await (await toggle('Bold')).isDisabled()).toBe(false);

    await locked.toggle();
    expect(fixture.componentInstance.locked()).toBe(false);
    expect(await locked.isPressed()).toBe(false);
  });
});
