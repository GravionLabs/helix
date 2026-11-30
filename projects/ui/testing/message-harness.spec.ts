import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxMessage } from '../src/lib/message/message';
import { HxMessageHarness, type HxMessageHarnessSeverity } from './message-harness';

@Component({
  imports: [HxMessage],
  template: `
    <hx-message severity="success">Saved</hx-message>
    <hx-message severity="info">New version available</hx-message>
    <hx-message severity="warn">Disk almost full</hx-message>
    <hx-message severity="error" closable closeLabel="Dismiss" (close)="closed = closed + 1">
      The card was declined.
    </hx-message>
    <hx-message severity="secondary">Draft</hx-message>
    <hx-message severity="contrast">Offline</hx-message>
  `,
})
class Host {
  closed = 0;
}

const cases: [HxMessageHarnessSeverity, string, string][] = [
  ['success', 'status', 'Saved'],
  ['info', 'status', 'New version available'],
  ['warn', 'status', 'Disk almost full'],
  ['error', 'alert', 'The card was declined.'],
  ['secondary', 'status', 'Draft'],
  ['contrast', 'status', 'Offline'],
];

describe('HxMessageHarness', () => {
  let fixture: ComponentFixture<Host>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  it.each(cases)('finds the %s message with role %s and its text', async (severity, role, text) => {
    const found = await loader.getAllHarnesses(HxMessageHarness.with({ severity }));

    expect(found).toHaveLength(1);
    expect(await found[0].getSeverity()).toBe(severity);
    expect(await found[0].getRole()).toBe(role);
    expect(await found[0].getText()).toBe(text);
  });

  it('finds a message by its whole text or a pattern', async () => {
    const saved = await loader.getHarness(HxMessageHarness.with({ text: 'Saved' }));
    expect(await saved.getSeverity()).toBe('success');

    const declined = await loader.getHarness(HxMessageHarness.with({ text: /declined/ }));
    expect(await declined.getSeverity()).toBe('error');

    expect(await loader.getHarnessOrNull(HxMessageHarness.with({ text: 'declined' }))).toBeNull();
  });

  it('combines the severity and the text filter', async () => {
    expect(
      await loader.getHarnessOrNull(
        HxMessageHarness.with({ severity: 'success', text: /declined/ }),
      ),
    ).toBeNull();
  });

  it('closes a closable message', async () => {
    const error = await loader.getHarness(HxMessageHarness.with({ severity: 'error' }));
    expect(await error.isClosable()).toBe(true);

    await error.close();

    expect(fixture.componentInstance.closed).toBe(1);
    expect(await (await error.host()).getAttribute('hidden')).not.toBeNull();
  });

  it('throws on close() of a message without a close button', async () => {
    const saved = await loader.getHarness(HxMessageHarness.with({ severity: 'success' }));
    expect(await saved.isClosable()).toBe(false);

    await expect(saved.close()).rejects.toThrow('shows no close button');
    expect(await (await saved.host()).getAttribute('hidden')).toBeNull();
  });
});
