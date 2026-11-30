import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxDialog, HxDialogService } from '../src/lib/dialog/dialog';
import { HxMessage } from '../src/lib/message/message';
import { HxDialogHarness } from './dialog-harness';
import { HxMessageHarness } from './message-harness';

@Component({
  imports: [HxMessage],
  template: `
    <p>Change the name.</p>
    <hx-message severity="warn">Names are public</hx-message>
  `,
})
class EditUser {}

@Component({
  imports: [HxDialog, HxMessage],
  template: `
    <hx-message severity="info">Behind the dialog</hx-message>
    <hx-dialog [(visible)]="profile" header="Edit profile" closeLabel="Dismiss">
      <p>Your profile.</p>
      <hx-message severity="error">Name is taken</hx-message>
      <button hxDialogFooter type="button">Save</button>
    </hx-dialog>
    <hx-dialog [(visible)]="locked" header="Locked" closable="false" [modal]="false">
      Wait.
    </hx-dialog>
    <hx-dialog [(visible)]="untitled" ariaLabel="Preview" [modal]="false">Picture</hx-dialog>
  `,
})
class Host {
  readonly dialogs = inject(HxDialogService);
  readonly profile = signal(false);
  readonly locked = signal(false);
  readonly untitled = signal(false);
}

describe('HxDialogHarness', () => {
  let fixture: ComponentFixture<Host>;
  let root: HarnessLoader;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    await fixture.whenStable();
  });

  // the overlay container outlives a fixture: destroy the host so no dialog leaks into the next test
  afterEach(() => TestBed.resetTestingModule());

  const dialog = (title: string | RegExp) => root.getHarness(HxDialogHarness.with({ title }));
  const open = async (visible: { set(value: boolean): void }) => {
    visible.set(true);
    await fixture.whenStable();
  };

  it('finds no dialog while none is open', async () => {
    expect(await root.getAllHarnesses(HxDialogHarness)).toHaveLength(0);
  });

  describe('of hx-dialog', () => {
    it('is found by its title through the document root loader', async () => {
      await open(fixture.componentInstance.profile);
      await open(fixture.componentInstance.locked);

      expect(await (await dialog('Edit profile')).getTitle()).toBe('Edit profile');
      expect(await (await dialog(/^Lock/)).getTitle()).toBe('Locked');
      expect(await root.getHarnessOrNull(HxDialogHarness.with({ title: 'Edit' }))).toBeNull();
    });

    it('reads the content text without the title and the footer', async () => {
      await open(fixture.componentInstance.locked);

      expect(await (await dialog('Locked')).getContentText()).toBe('Wait.');
    });

    it('finds the harnesses inside the dialog only', async () => {
      await open(fixture.componentInstance.profile);
      const profile = await dialog('Edit profile');

      const messages = await profile.getAllHarnesses(HxMessageHarness);
      expect(messages).toHaveLength(1);
      expect(await (await profile.getHarness(HxMessageHarness)).getText()).toBe('Name is taken');
    });

    it('sets visible to false on close()', async () => {
      await open(fixture.componentInstance.profile);
      const profile = await dialog('Edit profile');
      expect(await profile.isClosable()).toBe(true);

      await profile.close();

      expect(fixture.componentInstance.profile()).toBe(false);
      expect(await root.getAllHarnesses(HxDialogHarness)).toHaveLength(0);
    });

    it('throws on close() of a dialog without a close button', async () => {
      await open(fixture.componentInstance.locked);
      const locked = await dialog('Locked');
      expect(await locked.isClosable()).toBe(false);

      await expect(locked.close()).rejects.toThrow('shows no close button');
      expect(fixture.componentInstance.locked()).toBe(true);
    });

    it('has no title without a header', async () => {
      await open(fixture.componentInstance.untitled);

      expect(await (await root.getHarness(HxDialogHarness)).getTitle()).toBeNull();
    });
  });

  describe('of HxDialogService', () => {
    it('is found by its title, read, searched and closed', async () => {
      const ref = fixture.componentInstance.dialogs.open(EditUser, { header: 'Edit user' });
      let closed = false;
      ref.closed.subscribe(() => (closed = true));

      const user = await dialog('Edit user');
      expect(await user.getContentText()).toContain('Change the name.');
      const message = await user.getHarness(HxMessageHarness);
      expect(await message.getText()).toBe('Names are public');

      await user.close();

      expect(closed).toBe(true);
      expect(await root.getAllHarnesses(HxDialogHarness)).toHaveLength(0);
    });
  });
});
