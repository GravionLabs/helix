import { ApplicationInitStatus, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HX_APP_INFO, HX_UPDATE_BACKEND, HxUpdateService } from '@gravionlabs/helix-app';
import { HxStatusAppVersion } from '@gravionlabs/helix-app/workbench';
import { provideTauriAppInfo, readTauriIdentifier } from './app-info';

const app = vi.hoisted(() => ({
  loaded: vi.fn<() => void>(),
  getVersion: vi.fn<() => Promise<string>>(),
  getIdentifier: vi.fn<() => Promise<string>>(),
}));
vi.mock('@tauri-apps/api/app', () => {
  app.loaded();
  return { getVersion: app.getVersion, getIdentifier: app.getIdentifier };
});

@Component({ imports: [HxStatusAppVersion], template: '<hx-status-app-version />' })
class VersionHost {}

const check = vi.fn<() => Promise<null>>();

async function init(options?: Parameters<typeof provideTauriAppInfo>[0]) {
  TestBed.configureTestingModule({
    providers: [provideTauriAppInfo(options), { provide: HX_UPDATE_BACKEND, useValue: { check } }],
  });
  await TestBed.inject(ApplicationInitStatus).donePromise;
  return TestBed.inject(HX_APP_INFO);
}

describe('provideTauriAppInfo', () => {
  beforeEach(() => {
    check.mockReset().mockResolvedValue(null);
    app.getVersion.mockReset().mockResolvedValue('1.4.0');
    app.getIdentifier.mockReset().mockResolvedValue('dev.example.app');
  });
  afterEach(() => Reflect.deleteProperty(window, '__TAURI_INTERNALS__'));

  // First: the module factory runs only on the first load.
  it('is the fallback and stable outside Tauri, without loading Tauri', async () => {
    expect(await init({ fallbackVersion: '0.0.0' })).toEqual({
      version: '0.0.0',
      channel: 'stable',
    });
    expect(await readTauriIdentifier('x')).toBe('x');
    expect(app.loaded).not.toHaveBeenCalled();
  });

  it('has an empty version by default outside Tauri', async () => {
    expect(await init()).toEqual({ version: '', channel: 'stable' });
  });

  describe('inside Tauri', () => {
    beforeEach(() => Reflect.set(window, '__TAURI_INTERNALS__', {}));

    it('is rc for an .rc identifier: badge shown, no check at start', async () => {
      app.getIdentifier.mockResolvedValue('dev.example.app.rc');
      expect(await init()).toEqual({ version: '1.4.0', channel: 'rc' });

      const fixture = TestBed.createComponent(VersionHost);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.hx-status-channel')?.textContent?.trim()).toBe('RC');

      await TestBed.inject(HxUpdateService).start();
      expect(check).not.toHaveBeenCalled();
    });

    it('is stable for another identifier and a release version', async () => {
      expect(await init()).toEqual({ version: '1.4.0', channel: 'stable' });
      await TestBed.inject(HxUpdateService).start();
      expect(check).toHaveBeenCalledTimes(1);
    });

    it('is rc for an -rc version', async () => {
      app.getVersion.mockResolvedValue('1.4.0-rc.1');
      expect(await init()).toEqual({ version: '1.4.0-rc.1', channel: 'rc' });
    });

    it('lets the given channel win', async () => {
      app.getIdentifier.mockResolvedValue('dev.example.app.rc');
      expect(await init({ channel: 'stable' })).toEqual({ version: '1.4.0', channel: 'stable' });
    });

    it.each(['getVersion', 'getIdentifier'] as const)(
      'ends in the fallback when %s rejects',
      async (call) => {
        app[call].mockRejectedValue('denied');
        expect(await init({ fallbackVersion: '0.0.0' })).toEqual({
          version: '0.0.0',
          channel: 'stable',
        });
      },
    );

    it('reads the identifier, with the fallback on a failure', async () => {
      expect(await readTauriIdentifier()).toBe('dev.example.app');
      app.getIdentifier.mockRejectedValue('denied');
      expect(await readTauriIdentifier('x')).toBe('x');
    });
  });
});
