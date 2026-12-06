import { TestBed } from '@angular/core/testing';
import { HX_APP_INFO, type HxAppInfo, provideHxAppInfo } from '../app-info';
import {
  HX_UPDATE_AUTO_CHECK,
  HX_UPDATE_BACKEND,
  HX_UPDATE_BEFORE_INSTALL,
  HX_UPDATE_CURRENT_MS,
  HxUpdateService,
} from './update.service';
import { type HxUpdateBackend, noopUpdateBackend } from './update-backend';

const info = { version: '1.5.0', notes: 'Fixes', date: null };

function fake(
  over: Partial<HxUpdateBackend> = {},
): HxUpdateBackend & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    check: () => {
      calls.push('check');
      return Promise.resolve(info);
    },
    install: () => {
      calls.push('install');
      return Promise.resolve();
    },
    relaunch: () => {
      calls.push('relaunch');
      return Promise.resolve();
    },
    ...over,
  };
}

function service(backend: HxUpdateBackend, version = '1.4.0') {
  TestBed.configureTestingModule({
    providers: [
      { provide: HX_UPDATE_BACKEND, useValue: backend },
      provideHxAppInfo({ version }),
    ],
  });
  return TestBed.inject(HxUpdateService);
}

describe('HxUpdateService', () => {
  it('starts idle', () => {
    expect(service(fake()).state().status).toBe('idle');
  });

  it('goes checking, then available', async () => {
    const s = service(fake());
    const p = s.check();
    expect(s.state().status).toBe('checking');
    await p;
    expect(s.state()).toEqual({ status: 'available', update: info });
    expect(s.update()).toEqual(info);
  });

  it('is current when there is no update', async () => {
    const s = service(fake({ check: () => Promise.resolve(null) }));
    await s.check();
    expect(s.state().status).toBe('current');
    expect(s.update()).toBeNull();
  });

  it('reports the failed check step', async () => {
    const s = service(
      fake({ check: () => Promise.reject(new Error('offline')) }),
    );
    await s.check();
    expect(s.state()).toEqual({
      status: 'error',
      step: 'check',
      message: 'offline',
    });
  });

  it('installs, then restarts', async () => {
    const b = fake();
    const s = service(b);
    await s.check();
    const p = s.installAndRestart();
    expect(s.state().status).toBe('installing');
    await p;
    expect(b.calls).toEqual(['check', 'install', 'relaunch']);
  });

  it('reports the failed install and relaunch steps', async () => {
    const s = service(fake({ install: () => Promise.reject('disk full') }));
    await s.check();
    await s.installAndRestart();
    expect(s.state()).toEqual({
      status: 'error',
      step: 'install',
      message: 'disk full',
    });

    const r = service2(
      fake({ relaunch: () => Promise.reject(new Error('no')) }),
    );
    await r.check();
    await r.installAndRestart();
    expect(r.state()).toMatchObject({ status: 'error', step: 'relaunch' });
  });

  it('does not install without an available update', async () => {
    const b = fake();
    const s = service(b);
    await s.installAndRestart();
    expect(b.calls).toEqual([]);
  });

  it('checks at start on stable', async () => {
    const b = fake();
    await service(b).start();
    expect(b.calls).toEqual(['check']);
  });

  it('does not update itself on an RC build, but checks on request', async () => {
    const b = fake();
    const s = service(b, '1.5.0-rc.1');
    expect(s.channel).toBe('rc');
    await s.start();
    expect(b.calls).toEqual([]);
    expect(s.state().status).toBe('idle');
    await s.check();
    expect(b.calls).toEqual(['check']);
  });

  it('retries a failed install with the same update and without a new check', async () => {
    let fail = true;
    const b = fake({
      install: () => {
        b.calls.push('install');
        return fail
          ? Promise.reject(new Error('disk full'))
          : Promise.resolve();
      },
    });
    const s = service(b);
    await s.check();
    await s.installAndRestart();
    expect(s.state()).toMatchObject({ status: 'error', step: 'install' });
    fail = false;
    await s.installAndRestart();
    expect(b.calls).toEqual(['check', 'install', 'install', 'relaunch']);
  });

  it('does not check at start when the auto-check value is false, but checks on request', async () => {
    const b = fake();
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_UPDATE_BACKEND, useValue: b },
        { provide: HX_UPDATE_AUTO_CHECK, useValue: () => false },
        provideHxAppInfo({ version: '1.4.0' }),
      ],
    });
    const s = TestBed.inject(HxUpdateService);
    await s.start();
    expect(s.state().status).toBe('idle');
    expect(b.calls).toEqual([]);
    await s.check({ manual: true });
    expect(b.calls).toEqual(['check']);
  });

  it('reads the auto-check value at the time of the call', async () => {
    const b = fake();
    let on = false;
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_UPDATE_BACKEND, useValue: b },
        { provide: HX_UPDATE_AUTO_CHECK, useValue: () => on },
        provideHxAppInfo({ version: '1.4.0' }),
      ],
    });
    const s = TestBed.inject(HxUpdateService);
    await s.start();
    expect(b.calls).toEqual([]);
    on = true;
    await s.start();
    expect(b.calls).toEqual(['check']);
  });

  it('does not check at start on an RC build, whatever the auto-check value is', async () => {
    const b = fake();
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_UPDATE_BACKEND, useValue: b },
        { provide: HX_UPDATE_AUTO_CHECK, useValue: () => true },
        provideHxAppInfo({ version: '1.5.0-rc.1' }),
      ],
    });
    await TestBed.inject(HxUpdateService).start();
    expect(b.calls).toEqual([]);
  });

  it('reads version and channel from the app info when used', () => {
    const mutable = { version: '', channel: 'stable' } as {
      version: string;
      channel: HxAppInfo['channel'];
    };
    TestBed.configureTestingModule({
      providers: [{ provide: HX_APP_INFO, useValue: mutable }],
    });
    const s = TestBed.inject(HxUpdateService);
    mutable.version = '2.0.0-rc.1';
    mutable.channel = 'rc';
    expect(s.version).toBe('2.0.0-rc.1');
    expect(s.channel).toBe('rc');
  });

  function service2(backend: HxUpdateBackend) {
    TestBed.resetTestingModule();
    return service(backend);
  }
});

describe('HxUpdateService hook, progress and manual check', () => {
  const withHook = (
    backend: HxUpdateBackend,
    hook: () => void | Promise<void>,
  ) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_UPDATE_BACKEND, useValue: backend },
        { provide: HX_UPDATE_BEFORE_INSTALL, useValue: hook },
        provideHxAppInfo({ version: '1.4.0' }),
      ],
    });
    return TestBed.inject(HxUpdateService);
  };

  it('runs the hook while installing, before the install', async () => {
    const b = fake();
    const seen: string[] = [];
    const s: HxUpdateService = withHook(b, async () => {
      await Promise.resolve();
      seen.push(s.state().status);
      b.calls.push('hook');
    });
    await s.check();
    await s.installAndRestart();
    expect(seen).toEqual(['installing']);
    expect(b.calls).toEqual(['check', 'hook', 'install', 'relaunch']);
  });

  it('a throwing hook stops the install, and the install can be retried', async () => {
    const b = fake();
    let fail = true;
    const s = withHook(b, () => {
      if (fail) throw new Error('note not saved');
    });
    await s.check();
    await s.installAndRestart();
    expect(s.state()).toEqual({
      status: 'error',
      step: 'install',
      message: 'note not saved',
    });
    expect(b.calls).toEqual(['check']);
    fail = false;
    await s.installAndRestart();
    expect(b.calls).toEqual(['check', 'install', 'relaunch']);
  });

  it('carries the download percent while installing', async () => {
    let report!: (p: number | null) => void;
    let finish!: () => void;
    const s = service(
      fake({
        install: (onProgress) => {
          report = onProgress!;
          return new Promise<void>((r) => (finish = r));
        },
      }),
    );
    await s.check();
    const p = s.installAndRestart();
    await Promise.resolve();
    expect(s.state()).toMatchObject({ status: 'installing', percent: null });
    report(42);
    expect(s.state()).toMatchObject({ status: 'installing', percent: 42 });
    finish();
    await p;
  });

  describe('manual check', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('shows current for a moment, then goes idle', async () => {
      const s = service(fake({ check: () => Promise.resolve(null) }));
      await s.check({ manual: true });
      expect(s.state().status).toBe('current');
      expect(s.currentShown()).toBe(true);
      vi.advanceTimersByTime(HX_UPDATE_CURRENT_MS);
      expect(s.state().status).toBe('idle');
      expect(s.currentShown()).toBe(false);
    });

    it('an automatic check does not show current', async () => {
      const s = service(fake({ check: () => Promise.resolve(null) }));
      await s.check();
      expect(s.currentShown()).toBe(false);
    });
  });
});

describe('without a provider', () => {
  afterEach(() => Reflect.deleteProperty(window, '__TAURI_INTERNALS__'));

  it('the no-op backend never finds an update and never throws', async () => {
    expect(await noopUpdateBackend.check()).toBeNull();
    await expect(noopUpdateBackend.install()).resolves.toBeUndefined();
    await expect(noopUpdateBackend.relaunch()).resolves.toBeUndefined();
  });

  it('the backend is the no-op backend and the check ends current', async () => {
    expect(TestBed.inject(HX_UPDATE_BACKEND)).toBe(noopUpdateBackend);
    const s = TestBed.inject(HxUpdateService);
    await expect(s.check()).resolves.toBeUndefined();
    expect(s.state()).toEqual({ status: 'current' });
    expect(TestBed.inject(HX_APP_INFO).channel).toBe('stable');
  });

  it('the backend is the no-op backend inside Tauri too', () => {
    Reflect.set(window, '__TAURI_INTERNALS__', {});
    expect(TestBed.inject(HX_UPDATE_BACKEND)).toBe(noopUpdateBackend);
  });
});
