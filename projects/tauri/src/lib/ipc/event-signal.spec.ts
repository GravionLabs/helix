import { Injector, createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { eventSignal } from './event-signal';
import { HX_IPC_LISTEN, type HxListenFn } from './ipc';

function setup() {
  let handler: (payload: unknown) => void = () => undefined;
  const unlisten = vi.fn<() => void>();
  let settle!: { resolve: () => void; reject: (e: unknown) => void };
  const gate = new Promise<void>((resolve, reject) => (settle = { resolve, reject }));
  const listen = vi.fn<(event: string, h: (payload: unknown) => void) => Promise<() => void>>(
    async (_event, h) => {
      handler = h;
      await gate;
      return unlisten;
    },
  );
  TestBed.configureTestingModule({
    providers: [{ provide: HX_IPC_LISTEN, useValue: listen as unknown as HxListenFn }],
  });
  const child = createEnvironmentInjector([], TestBed.inject(Injector) as never);
  const make = <T>(initialValue?: T) =>
    runInInjectionContext(child, () => eventSignal<T>('ev', { initialValue }));
  return {
    listen,
    unlisten,
    settle,
    child,
    make,
    emit: (p: unknown) => handler(p),
  };
}

const flush = () => new Promise<void>((r) => setTimeout(r));

describe('eventSignal', () => {
  it('is the initial value, then the payload', async () => {
    const t = setup();
    const s = t.make<number>(1);
    expect(s()).toBe(1);
    t.settle.resolve();
    await flush();
    t.emit(5);
    expect(s()).toBe(5);
    expect(t.listen).toHaveBeenCalledWith('ev', expect.any(Function));
  });

  it('is undefined without an initial value', () => {
    expect(setup().make()()).toBeUndefined();
  });

  it('unlistens once on destroy and ignores later events', async () => {
    const t = setup();
    const s = t.make<number>();
    t.settle.resolve();
    await flush();
    t.emit(1);
    t.child.destroy();
    t.emit(2);
    expect(s()).toBe(1);
    expect(t.unlisten).toHaveBeenCalledTimes(1);
  });

  it('unlistens once when destroyed before listen resolved', async () => {
    const t = setup();
    t.make();
    t.child.destroy();
    expect(t.unlisten).not.toHaveBeenCalled();
    t.settle.resolve();
    await flush();
    expect(t.unlisten).toHaveBeenCalledTimes(1);
  });

  it('keeps the initial value on a rejected listen without unhandled rejection', async () => {
    const t = setup();
    const s = t.make<string>('x');
    t.settle.reject(new Error('no tauri'));
    await flush();
    expect(s()).toBe('x');
  });

  it('throws outside an injection context without an injector', () => {
    expect(() => eventSignal('ev')).toThrowError(/NG0203/);
  });

  it('works with options.injector outside a context', async () => {
    const t = setup();
    const s = eventSignal<number>('ev', { injector: t.child });
    t.settle.resolve();
    await flush();
    t.emit(3);
    expect(s()).toBe(3);
  });
});
