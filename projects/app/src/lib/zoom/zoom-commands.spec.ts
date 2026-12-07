import { ApplicationInitStatus } from '@angular/core';
import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HxCommandRegistry } from '../commands/command-registry';
import { provideHxShortcuts } from '../shortcuts/shortcut-dispatch';
import { hxMemoryStorageBackend } from '../storage/memory-storage-backend';
import { HX_ZOOM_BACKEND } from './zoom-backend';
import {
  HX_ZOOM_IN_COMMAND,
  HX_ZOOM_OUT_COMMAND,
  HX_ZOOM_RESET_COMMAND,
  HxZoom,
  type HxZoomOptions,
  provideHxZoom,
} from './zoom';

async function setUp(options: HxZoomOptions = {}) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: HX_ZOOM_BACKEND, useValue: { apply: () => undefined } },
      provideHxZoom({ storage: hxMemoryStorageBackend(), ...options }),
      provideHxShortcuts(),
    ],
  });
  const zoom = TestBed.inject(HxZoom);
  const registry = TestBed.inject(HxCommandRegistry);
  await TestBed.inject(ApplicationInitStatus).donePromise;
  return { zoom, registry };
}

describe('zoom commands', () => {
  it('zooms in and resets', async () => {
    const { zoom, registry } = await setUp();
    expect(registry.execute(HX_ZOOM_IN_COMMAND)).toBe(true);
    expect(zoom.value()).toBe(110);
    expect(registry.execute(HX_ZOOM_OUT_COMMAND)).toBe(true);
    registry.execute(HX_ZOOM_OUT_COMMAND);
    expect(zoom.value()).toBe(90);
    registry.execute(HX_ZOOM_RESET_COMMAND);
    expect(zoom.value()).toBe(100);
  });

  it('lists zoom in only below max and zoom out only above min', async () => {
    const { zoom, registry } = await setUp();
    const ids = () => registry.available().map((c) => c.id);
    zoom.set(zoom.max);
    expect(ids()).not.toContain(HX_ZOOM_IN_COMMAND);
    expect(ids()).toContain(HX_ZOOM_OUT_COMMAND);
    zoom.set(zoom.min);
    expect(ids()).not.toContain(HX_ZOOM_OUT_COMMAND);
    expect(ids()).toContain(HX_ZOOM_IN_COMMAND);
  });

  it('has titles, group and default shortcuts', async () => {
    const { registry } = await setUp();
    expect(registry.get('view.zoomIn')).toMatchObject({
      title: 'Zoom In',
      group: 'View',
      shortcut: 'Mod+=',
    });
    expect(registry.get('view.zoomOut')).toMatchObject({
      title: 'Zoom Out',
      shortcut: 'Mod+-',
    });
    expect(registry.get('view.zoomReset')).toMatchObject({
      title: 'Reset Zoom',
      shortcut: 'Mod+0',
    });
  });

  it('zooms in on the key event of Mod+=', async () => {
    document.documentElement.setAttribute('data-platform', 'linux');
    const { zoom } = await setUp();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: '=',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(zoom.value()).toBe(110);
    document.documentElement.removeAttribute('data-platform');
  });

  it('registers none with commands: false', async () => {
    const { registry } = await setUp({ commands: false });
    expect(registry.commands()).toEqual([]);
  });

  it('unregisters when the injector is destroyed', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: HX_ZOOM_BACKEND, useValue: { apply: () => undefined } }],
    });
    const registry = TestBed.inject(HxCommandRegistry);
    const child = createEnvironmentInjector(
      [provideHxZoom({ storage: hxMemoryStorageBackend() })],
      TestBed.inject(EnvironmentInjector),
    );
    expect(registry.commands().length).toBe(3);
    child.destroy();
    expect(registry.commands()).toEqual([]);
  });
});
