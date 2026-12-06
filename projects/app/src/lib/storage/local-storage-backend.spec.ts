import { hxLocalStorageBackend } from './local-storage-backend';

describe('hxLocalStorageBackend', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('reads an absent key as missing', async () => {
    expect(await hxLocalStorageBackend().read('a')).toEqual({ state: 'missing' });
  });

  it('reads a stored JSON object', async () => {
    localStorage.setItem('a', '{"size":12}');
    expect(await hxLocalStorageBackend().read('a')).toEqual({ state: 'ok', value: { size: 12 } });
  });

  it.each(['"x"', '[1]', 'null', '1', '{"a":', ''])('reads %j as damaged', async (text) => {
    localStorage.setItem('a', text);
    expect(await hxLocalStorageBackend().read('a')).toEqual({ state: 'damaged' });
  });

  it('reads what it has written, each key on its own', async () => {
    const backend = hxLocalStorageBackend();
    await backend.write('a', { list: [1, { x: null }] });
    await backend.write('b', { other: true });
    expect(await backend.read('a')).toEqual({ state: 'ok', value: { list: [1, { x: null }] } });
    expect(await backend.read('b')).toEqual({ state: 'ok', value: { other: true } });
  });

  it('puts the prefix in front of the key', async () => {
    const backend = hxLocalStorageBackend({ prefix: 'app.' });
    await backend.write('a', { x: 1 });
    expect(localStorage.getItem('app.a')).toBe('{"x":1}');
    expect(localStorage.getItem('a')).toBeNull();
    expect(await backend.read('a')).toEqual({ state: 'ok', value: { x: 1 } });
  });

  it('with blocked storage reads missing and rejects the write', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    const backend = hxLocalStorageBackend();
    expect(await backend.read('a')).toEqual({ state: 'missing' });
    await expect(backend.write('a', {})).rejects.toThrow('localStorage is not available');
  });

  it('with storage that throws on use reads missing and rejects the write', async () => {
    const fail = () => {
      throw new Error('full');
    };
    vi.spyOn(window, 'localStorage', 'get').mockReturnValue({
      getItem: fail,
      setItem: fail,
    } as unknown as Storage);
    const backend = hxLocalStorageBackend();
    expect(await backend.read('a')).toEqual({ state: 'missing' });
    await expect(backend.write('a', {})).rejects.toThrow('full');
  });

  describe('watch', () => {
    const raise = (key: string | null, storageArea: Storage | null = null) =>
      window.dispatchEvent(new StorageEvent('storage', { key, storageArea }));

    it('reports a storage event of its key only, until stopped', () => {
      const listener = vi.fn<() => void>();
      const stop = hxLocalStorageBackend({ prefix: 'app.' }).watch('a', listener);
      raise('app.b');
      raise('a');
      expect(listener).not.toHaveBeenCalled();
      raise('app.a');
      expect(listener).toHaveBeenCalledTimes(1);
      stop();
      raise('app.a');
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('reports a cleared storage and ignores sessionStorage', () => {
      const listener = vi.fn<() => void>();
      const stop = hxLocalStorageBackend().watch('a', listener);
      raise('a', sessionStorage);
      expect(listener).not.toHaveBeenCalled();
      raise(null, localStorage);
      expect(listener).toHaveBeenCalledTimes(1);
      stop();
    });
  });
});
