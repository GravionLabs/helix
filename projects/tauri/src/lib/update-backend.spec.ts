import { TestBed } from '@angular/core/testing';
import { HX_UPDATE_BACKEND, HxUpdateService, noopUpdateBackend } from '@gravionlabs/helix-app';
import { defaultUpdateBackend, provideTauriUpdater, tauriUpdateBackend } from './update-backend';

const core = vi.hoisted(() => {
  class Channel<T> {
    onmessage: (m: T) => void = () => undefined;
  }
  return {
    invoke: vi.fn<(cmd: string, args?: Record<string, unknown>) => Promise<unknown>>(),
    Channel,
  };
});
vi.mock('@tauri-apps/api/core', () => core);
const plugin = { check: core.invoke };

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
    plugin.check.mockResolvedValue({ version: '1.5.0', notes: 'Fixes', date: null });
    expect(TestBed.inject(HX_UPDATE_BACKEND)).not.toBe(noopUpdateBackend);
    const s = TestBed.inject(HxUpdateService);
    await s.check();
    expect(s.state()).toEqual({
      status: 'available',
      update: { version: '1.5.0', notes: 'Fixes', date: null },
    });
  });
});

describe('tauriUpdateBackend', () => {
  beforeEach(() => core.invoke.mockReset());

  it('check returns null for null and the update otherwise, with one command call', async () => {
    core.invoke.mockResolvedValueOnce(null);
    expect(await tauriUpdateBackend().check()).toBeNull();
    core.invoke.mockResolvedValueOnce({
      version: '2.0.0',
      currentVersion: '1.0.0',
      notes: 'n',
      date: 'd',
    });
    expect(await tauriUpdateBackend().check()).toEqual({ version: '2.0.0', notes: 'n', date: 'd' });
    expect(core.invoke).toHaveBeenCalledTimes(2);
    expect(core.invoke).toHaveBeenCalledWith('plugin:helix|update_check');
  });

  it('install passes a channel whose messages reach onProgress', async () => {
    const onProgress = vi.fn<(p: number | null) => void>();
    core.invoke.mockImplementationOnce(async (_cmd, args) => {
      const ch = args?.['onProgress'] as { onmessage: (m: number | null) => void };
      ch.onmessage(42);
      ch.onmessage(null);
    });
    await tauriUpdateBackend().install(onProgress);
    expect(core.invoke.mock.calls[0][0]).toBe('plugin:helix|update_install');
    expect(onProgress.mock.calls).toEqual([[42], [null]]);
  });

  it('relaunch resolves', async () => {
    await expect(tauriUpdateBackend().relaunch()).resolves.toBeUndefined();
  });

  it('a string rejection becomes an Error with that message', async () => {
    const reject = async (run: () => Promise<unknown>): Promise<unknown> => {
      core.invoke.mockRejectedValueOnce('x');
      try {
        await run();
      } catch (e) {
        return e;
      }
      return null;
    };
    for (const run of [() => tauriUpdateBackend().check(), () => tauriUpdateBackend().install()]) {
      const error = await reject(run);
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe('x');
    }
  });
});
