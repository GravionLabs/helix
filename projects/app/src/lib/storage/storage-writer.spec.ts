import type { HxStorageBackend } from './storage-model';
import { hxStorageWriter } from './storage-writer';

/** A backend whose writes end when the test says so. */
function manualBackend() {
  const started: unknown[] = [];
  const open: { resolve: () => void; reject: (error: unknown) => void }[] = [];
  const backend: HxStorageBackend = {
    read: async () => ({ state: 'missing' }),
    write: (key, value) => {
      started.push([key, value]);
      return new Promise<void>((resolve, reject) => open.push({ resolve, reject }));
    },
  };
  /** Lets the code waiting for an ended write run. */
  const settle = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };
  const succeed = () => {
    open.shift()!.resolve();
    return settle();
  };
  const fail = (error: unknown) => {
    open.shift()!.reject(error);
    return settle();
  };
  return { backend, started, open, succeed, fail, settle };
}

describe('hxStorageWriter', () => {
  it('calls onWritten after a write that reached the backend, not after a failed one', async () => {
    const { backend, succeed, fail } = manualBackend();
    const onWritten = vi.fn<() => void>();
    const writer = hxStorageWriter(backend, 'k', { onError: () => {}, onWritten });
    writer.write({ n: 1 });
    writer.write({ n: 2 });
    await fail(new Error('full'));
    expect(onWritten).not.toHaveBeenCalled();
    await succeed();
    expect(onWritten).toHaveBeenCalledTimes(1);
  });

  it('has nothing pending at first, and flush resolves', async () => {
    const writer = hxStorageWriter(manualBackend().backend, 'k');
    expect(writer.pending()).toBe(false);
    await writer.flush();
  });

  it('writes the first value and then only the last, one at a time', async () => {
    const { backend, started, open, succeed, settle } = manualBackend();
    const writer = hxStorageWriter(backend, 'k');
    writer.write({ n: 1 });
    writer.write({ n: 2 });
    writer.write({ n: 3 });
    let flushed = false;
    const flush = writer.flush().then(() => (flushed = true));

    await settle();
    expect(started).toEqual([['k', { n: 1 }]]);
    expect(open.length).toBe(1);

    await succeed();
    expect(started).toEqual([
      ['k', { n: 1 }],
      ['k', { n: 3 }],
    ]);
    expect(open.length).toBe(1);
    expect(flushed).toBe(false);
    expect(writer.pending()).toBe(true);

    await succeed();
    await flush;
    expect(writer.pending()).toBe(false);
    expect(started.length).toBe(2);
  });

  it('reports a failed write and goes on with the queued and later values', async () => {
    const { backend, started, succeed, fail } = manualBackend();
    const onError = vi.fn<(error: unknown) => void>();
    const writer = hxStorageWriter(backend, 'k', { onError });
    writer.write({ n: 1 });
    writer.write({ n: 2 });
    await fail('full');
    expect(onError.mock.calls).toEqual([['full']]);
    await succeed();
    await writer.flush();
    expect(writer.pending()).toBe(false);

    writer.write({ n: 3 });
    await fail('again');
    await writer.flush();
    expect(writer.pending()).toBe(false);
    writer.write({ n: 4 });
    await succeed();
    await writer.flush();
    expect(started.map((entry) => (entry as [string, unknown])[1])).toEqual([
      { n: 1 },
      { n: 2 },
      { n: 3 },
      { n: 4 },
    ]);
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it('survives a backend that throws at once and an onError that throws', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const write = vi.fn<HxStorageBackend['write']>(() => {
      throw new Error('broken');
    });
    const writer = hxStorageWriter({ read: async () => ({ state: 'missing' }), write }, 'k', {
      onError: () => {
        throw new Error('handler');
      },
    });
    writer.write({ n: 1 });
    await writer.flush();
    expect(writer.pending()).toBe(false);
    writer.write({ n: 2 });
    await writer.flush();
    expect(write).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });

  it('logs a failed write without onError', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { backend, fail } = manualBackend();
    const writer = hxStorageWriter(backend, 'k');
    writer.write({ n: 1 });
    await fail('full');
    expect(log).toHaveBeenCalledWith('full');
    log.mockRestore();
  });
});
