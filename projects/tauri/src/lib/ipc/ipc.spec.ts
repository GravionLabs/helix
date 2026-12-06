import { Service, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type HxCommandError, isHxCommandError } from './command-error';
import fixture from './command-error.fixture.json';
import { HX_IPC_CHANNEL, HX_IPC_INVOKE, HX_IPC_LISTEN, type HxInvokeFn } from './ipc';

const tauri = vi.hoisted(() => ({
  loaded: [] as string[],
  invoke: vi.fn<(command: string, args?: Record<string, unknown>) => Promise<unknown>>(),
  listen:
    vi.fn<(event: string, handler: (e: { payload: unknown }) => void) => Promise<() => void>>(),
}));

vi.mock('@tauri-apps/api/core', () => {
  tauri.loaded.push('core');
  return {
    invoke: tauri.invoke,
    Channel: class {
      id = 1;
      onmessage: (message: unknown) => void = () => undefined;
    },
  };
});
vi.mock('@tauri-apps/api/event', () => {
  tauri.loaded.push('event');
  return { listen: tauri.listen };
});

@Service()
class Notes {
  private readonly invoke = inject(HX_IPC_INVOKE);

  run(): Promise<unknown> {
    return this.invoke('x', { a: 1 });
  }
}

// The first two tests need the Tauri modules not loaded yet, so they stay first and in one `describe`.
describe('IPC', () => {
  beforeEach(() => {
    tauri.invoke.mockReset();
    tauri.listen.mockReset();
  });

  it('is replaced with useValue without loading Tauri', async () => {
    const fake = vi.fn<() => Promise<string>>().mockResolvedValue('fake');
    TestBed.configureTestingModule({
      providers: [{ provide: HX_IPC_INVOKE, useValue: fake as HxInvokeFn }],
    });
    expect(await TestBed.inject(Notes).run()).toBe('fake');
    expect(fake).toHaveBeenCalledWith('x', { a: 1 });
    expect(tauri.loaded).toEqual([]);
  });

  it('loads Tauri on the first call and reaches its invoke', async () => {
    tauri.invoke.mockResolvedValue('real');
    const notes = TestBed.inject(Notes);
    TestBed.inject(HX_IPC_LISTEN);
    TestBed.inject(HX_IPC_CHANNEL);
    expect(tauri.loaded).toEqual([]);
    expect(await notes.run()).toBe('real');
    expect(tauri.invoke.mock.calls).toEqual([['x', { a: 1 }]]);
    expect(tauri.loaded).toEqual(['core']);
  });

  describe('HX_IPC_INVOKE rejects with HxCommandError', () => {
    async function rejection(reason: unknown): Promise<HxCommandError> {
      tauri.invoke.mockRejectedValue(reason);
      const error: unknown = await TestBed.inject(Notes)
        .run()
        .catch((e: unknown) => e);
      if (!isHxCommandError(error)) throw new Error('not an HxCommandError');
      return error;
    }

    it('keeps code, message and detail of the wire shape', async () => {
      const error = await rejection(fixture);
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('HxCommandError');
      expect(error.command).toBe('x');
      expect(error.code).toBe('not-found');
      expect(error.message).toBe('m');
      expect(error.detail).toEqual({ id: 1 });
    });

    it('has no detail when the command sent none', async () => {
      const error = await rejection({ code: 'busy', message: 'm' });
      expect(error.code).toBe('busy');
      expect(error.detail).toBeUndefined();
    });

    it('takes a string as the message', async () => {
      const error = await rejection('disk full');
      expect(error.command).toBe('x');
      expect(error.code).toBe('unknown');
      expect(error.message).toBe('disk full');
      expect(error.detail).toBeUndefined();
    });

    it.each([
      [null],
      [undefined],
      [7],
      [['a', 'b']],
      [{ code: 5, message: 'm' }],
      [{ message: 'm' }],
      [new TypeError('boom')],
    ])('keeps anything else as the detail: %o', async (reason) => {
      const error = await rejection(reason);
      expect(error.code).toBe('unknown');
      expect(error.detail).toBe(reason);
    });
  });

  it('isHxCommandError is false for other values', () => {
    expect(isHxCommandError(new Error('m'))).toBe(false);
    expect(isHxCommandError(fixture)).toBe(false);
    expect(isHxCommandError(null)).toBe(false);
  });

  it('HX_IPC_LISTEN passes the payload and its result stops the listener', async () => {
    let emit: ((e: { payload: unknown }) => void) | null = null;
    tauri.listen.mockImplementation((event, handler) => {
      if (event === 'changed') emit = handler;
      return Promise.resolve(() => (emit = null));
    });
    const send = (payload: unknown): void => emit?.({ payload });
    const seen: string[] = [];
    const stop = await TestBed.inject(HX_IPC_LISTEN)<string>('changed', (p) => seen.push(p));
    send('a');
    stop();
    send('b');
    expect(seen).toEqual(['a']);
  });

  it('HX_IPC_CHANNEL delivers the messages a command sends', async () => {
    tauri.invoke.mockImplementation((_command, args) => {
      const { onEvent } = args as { onEvent: { onmessage(message: unknown): void } };
      onEvent.onmessage('started');
      onEvent.onmessage('done');
      return Promise.resolve();
    });
    const seen: string[] = [];
    const onEvent = await TestBed.inject(HX_IPC_CHANNEL)<string>((m) => seen.push(m));
    await TestBed.inject(HX_IPC_INVOKE)('download', { onEvent });
    expect(seen).toEqual(['started', 'done']);
  });
});
