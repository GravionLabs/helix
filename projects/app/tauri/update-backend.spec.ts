import { TestBed } from '@angular/core/testing';
import { HX_UPDATE_BACKEND, HxUpdateService, noopUpdateBackend } from '@gravionlabs/helix-app';
import { defaultUpdateBackend, provideTauriUpdater } from './update-backend';

const plugin = vi.hoisted(() => ({ check: vi.fn<() => Promise<unknown>>() }));
vi.mock('@tauri-apps/plugin-updater', () => plugin);

describe('provideTauriUpdater', () => {
  beforeEach(() => {
    plugin.check.mockReset();
    TestBed.configureTestingModule({ providers: [provideTauriUpdater()] });
  });
  afterEach(() => Reflect.deleteProperty(window, '__TAURI_INTERNALS__'));

  it('is the no-op backend outside Tauri', async () => {
    expect(defaultUpdateBackend()).toBe(noopUpdateBackend);
    expect(TestBed.inject(HX_UPDATE_BACKEND)).toBe(noopUpdateBackend);
    const s = TestBed.inject(HxUpdateService);
    await s.check();
    expect(s.state()).toEqual({ status: 'current' });
    expect(plugin.check).not.toHaveBeenCalled();
  });

  it('is the Tauri backend inside Tauri', async () => {
    Reflect.set(window, '__TAURI_INTERNALS__', {});
    plugin.check.mockResolvedValue({ version: '1.5.0', body: 'Fixes' });
    expect(TestBed.inject(HX_UPDATE_BACKEND)).not.toBe(noopUpdateBackend);
    const s = TestBed.inject(HxUpdateService);
    await s.check();
    expect(s.state()).toEqual({
      status: 'available',
      update: { version: '1.5.0', notes: 'Fixes', date: null },
    });
  });
});
