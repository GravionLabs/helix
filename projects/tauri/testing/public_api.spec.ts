import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HX_IPC_CHANNEL,
  HX_IPC_INVOKE,
  HX_IPC_LISTEN,
  HxCommandError,
  eventSignal,
  isHxCommandError,
  type HxIpcRegistryChannel,
} from '@gravionlabs/helix-tauri';
import * as api from './public_api';
import { HxIpcMock, provideHxIpcMock } from './public_api';

const here = dirname(fileURLToPath(import.meta.url));

function setup(answers?: Record<string, unknown>) {
  TestBed.configureTestingModule({ providers: provideHxIpcMock(answers) });
  return TestBed.inject(HxIpcMock);
}

describe('@gravionlabs/helix-tauri/testing', () => {
  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual(['HxIpcMock', 'provideHxIpcMock']);
  });

  it('answers a command and records its calls', async () => {
    const mock = setup();
    mock.answer('load', [1]);
    const invoke = TestBed.inject(HX_IPC_INVOKE);
    expect(await invoke<number[]>('load', { id: 3 })).toEqual([1]);
    expect(mock.calls('load')).toEqual([{ id: 3 }]);
    expect(mock.commands()).toEqual(['load']);
  });

  it('takes initial answers and function answers', async () => {
    const mock = setup({
      twice: (args: { n: number }) => Promise.resolve(args.n * 2),
    });
    expect(await TestBed.inject(HX_IPC_INVOKE)('twice', { n: 4 })).toBe(8);
    mock.answer('boom', () => {
      throw new Error('bad');
    });
    const error = await TestBed.inject(HX_IPC_INVOKE)('boom').catch((e: unknown) => e);
    expect(isHxCommandError(error) && error.message).toBe('bad');
  });

  it('emits to listeners and eventSignal, and counts them', async () => {
    const mock = setup();
    const handler = vi.fn<(payload: number) => void>();
    const stop = await TestBed.inject(HX_IPC_LISTEN)('changed', handler);
    const signal = runInInjectionContext(TestBed.inject(Injector), () =>
      eventSignal<number>('changed'),
    );
    await Promise.resolve();
    expect(mock.listeners('changed')).toBe(2);
    mock.emit('changed', 2);
    expect(handler).toHaveBeenCalledWith(2);
    expect(signal()).toBe(2);
    stop();
    TestBed.resetTestingModule();
    await new Promise((resolve) => setTimeout(resolve));
    expect(mock.listeners('changed')).toBe(0);
  });

  it('lets a command handler send on its channel', async () => {
    const mock = setup();
    mock.answer('download', (args: { onEvent: HxIpcRegistryChannel<number> }) => {
      args.onEvent.send(50);
      return 'done';
    });
    const onMessage = vi.fn<(message: number) => void>();
    const onEvent = await TestBed.inject(HX_IPC_CHANNEL)<number>(onMessage);
    expect(await TestBed.inject(HX_IPC_INVOKE)('download', { onEvent })).toBe('done');
    expect(onMessage).toHaveBeenCalledWith(50);
  });

  it('rejects a command without an answer and names it', async () => {
    setup();
    await expect(TestBed.inject(HX_IPC_INVOKE)('missing')).rejects.toThrow(/missing/);
  });

  it('fails a command with an HxCommandError', async () => {
    const mock = setup();
    mock.fail('save', { code: 'busy', message: 'm' });
    const error = await TestBed.inject(HX_IPC_INVOKE)('save').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HxCommandError);
    expect(error).toMatchObject({
      command: 'save',
      code: 'busy',
      message: 'm',
    });
  });

  it('reset clears answers, calls and listeners', async () => {
    const mock = setup({ a: 1 });
    await TestBed.inject(HX_IPC_INVOKE)('a');
    await TestBed.inject(HX_IPC_LISTEN)('e', () => undefined);
    mock.reset();
    expect(mock.calls('a')).toEqual([]);
    expect(mock.listeners('e')).toBe(0);
    await expect(TestBed.inject(HX_IPC_INVOKE)('a')).rejects.toThrow(/"a"/);
  });

  it('imports nothing from @tauri-apps or Vitest, and the main entry does not import it', () => {
    const files = readdirSync(here).filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'));
    for (const file of files) {
      expect(readFileSync(join(here, file), 'utf8'), file).not.toMatch(
        /['"](@tauri-apps\/|vitest)/,
      );
    }
    const src = join(here, '..', 'src');
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    for (const file of walk(src).filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/helix-tauri\/testing|\.\.\/testing/);
    }
  });
});
