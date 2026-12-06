import { hxMemoryStorageBackend } from './memory-storage-backend';

describe('hxMemoryStorageBackend', () => {
  it('starts with the initial documents', async () => {
    const backend = hxMemoryStorageBackend({ a: { x: 1 } });
    expect(await backend.read('a')).toEqual({ state: 'ok', value: { x: 1 } });
    expect(await backend.read('b')).toEqual({ state: 'missing' });
  });

  it('reads what was written, as a copy', async () => {
    const backend = hxMemoryStorageBackend();
    const value = { x: 1 };
    await backend.write('a', value);
    value.x = 2;
    expect(await backend.read('a')).toEqual({ state: 'ok', value: { x: 1 } });
  });

  it('reports an outside change of the key, not its own write, until stopped', async () => {
    const backend = hxMemoryStorageBackend();
    const listener = vi.fn<() => void>();
    const stop = backend.watch('a', listener);
    await backend.write('a', { x: 1 });
    backend.changeOutside('b', { x: 1 });
    expect(listener).not.toHaveBeenCalled();
    backend.changeOutside('a', { x: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(await backend.read('a')).toEqual({ state: 'ok', value: { x: 2 } });
    stop();
    backend.changeOutside('a', null);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(await backend.read('a')).toEqual({ state: 'missing' });
  });

  it('damages a document and reports it', async () => {
    const backend = hxMemoryStorageBackend({ a: { x: 1 } });
    const listener = vi.fn<() => void>();
    backend.watch('a', listener);
    backend.damage('a');
    expect(await backend.read('a')).toEqual({ state: 'damaged' });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
