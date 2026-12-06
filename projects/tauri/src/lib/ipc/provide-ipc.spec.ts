import { TestBed } from '@angular/core/testing';
import { HX_IPC_CHANNEL, HX_IPC_INVOKE, HX_IPC_LISTEN } from './ipc';
import { provideHxIpc } from './provide-ipc';
import { type HxSampleBackend, HxUnansweredCommandError, hxSampleBackend } from './sample-backend';

function setup(provider: ReturnType<typeof provideHxIpc>) {
  TestBed.configureTestingModule({ providers: [provider] });
  return {
    invoke: TestBed.inject(HX_IPC_INVOKE),
    listen: TestBed.inject(HX_IPC_LISTEN),
    channel: TestBed.inject(HX_IPC_CHANNEL),
  };
}

describe('provideHxIpc', () => {
  afterEach(() => {
    delete (window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
    delete window.__hxIpc;
  });

  it('answers from the sample outside Tauri and delivers emitted events', async () => {
    const sample = hxSampleBackend({ answers: { add: (a) => Number(a?.['x']) + 1 } });
    const { invoke, listen } = setup(provideHxIpc({ sample }));
    expect(await invoke('add', { x: 1 })).toBe(2);
    const seen: unknown[] = [];
    await listen('ping', (p) => seen.push(p));
    sample.emit('ping', 5);
    expect(seen).toEqual([5]);
  });

  it('loads a lazy sample once', async () => {
    const load = vi.fn<() => Promise<HxSampleBackend>>(async () =>
      hxSampleBackend({ fixed: { a: 1 } }),
    );
    const { invoke } = setup(provideHxIpc({ sample: load }));
    expect(await invoke('a')).toBe(1);
    expect(await invoke('a')).toBe(1);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('never calls the sample function inside Tauri', () => {
    (window as unknown as Record<string, unknown>)['__TAURI_INTERNALS__'] = {};
    const sample = vi.fn<() => Promise<HxSampleBackend>>(async () => hxSampleBackend());
    setup(provideHxIpc({ sample }));
    expect(sample).not.toHaveBeenCalled();
  });

  it('rejects every command outside Tauri without a sample', async () => {
    const { invoke } = setup(provideHxIpc());
    await expect(invoke('x')).rejects.toThrow(/outside Tauri/);
  });

  it('exposes the backend on window.__hxIpc', () => {
    const sample = hxSampleBackend();
    setup(provideHxIpc({ sample, expose: true }));
    expect(window.__hxIpc).toBe(sample);
  });

  it('exposes a lazily loaded backend after the first call', async () => {
    const sample = hxSampleBackend({ fixed: { a: 1 } });
    const { invoke } = setup(provideHxIpc({ sample: async () => sample, expose: true }));
    await invoke('a');
    expect(window.__hxIpc).toBe(sample);
  });

  it('gives a handler a channel it can send on', async () => {
    const sample = hxSampleBackend({
      answers: {
        run: (args) => {
          const ch = args?.['ch'] as { send(m: number): void };
          ch.send(7);
          return 'done';
        },
      },
    });
    const { invoke, channel } = setup(provideHxIpc({ sample }));
    const got: number[] = [];
    const ch = await channel<number>((m) => got.push(m));
    expect(await invoke('run', { ch })).toBe('done');
    expect(got).toEqual([7]);
  });
});

describe('hxSampleBackend', () => {
  afterEach(() => vi.useRealTimers());

  it('gives every call of a fixed answer its own copy', async () => {
    const b = hxSampleBackend({ fixed: { list: [1] } });
    const first = await b.invoke<number[]>('list');
    first.push(2);
    expect(await b.invoke('list')).toEqual([1]);
  });

  it('rejects an unanswered command and lists it in failures', async () => {
    const b = hxSampleBackend();
    await b.invoke('nope').catch(() => undefined);
    await expect(b.invoke('nope')).rejects.toBeInstanceOf(HxUnansweredCommandError);
    expect(b.failures).toEqual(['nope', 'nope']);
    expect(b.calls.map((c) => c.command)).toEqual(['nope', 'nope']);
  });

  it('set replaces a fixed answer', async () => {
    const b = hxSampleBackend();
    b.set('v', 3);
    expect(await b.invoke('v')).toBe(3);
  });

  it('waits delay before the answer', async () => {
    vi.useFakeTimers();
    const b = hxSampleBackend({ fixed: { a: 1 }, delay: 50 });
    let done = false;
    const p = b.invoke('a').then(() => (done = true));
    await vi.advanceTimersByTimeAsync(49);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await p;
    expect(done).toBe(true);
  });
});
