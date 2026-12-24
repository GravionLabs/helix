import type { HxStorageBackend } from './storage-model';

export interface HxStorageWriterOptions {
  /** Gets what a failed write rejected with; by default it is logged to the console. */
  readonly onError?: (error: unknown) => void;
  /** Called after each write that reached the backend. */
  readonly onWritten?: () => void;
}

/** Writes one document of a backend, one write at a time. */
export interface HxStorageWriter {
  /** Queues the value. While a write runs, a later value replaces the queued one. */
  write(value: Record<string, unknown>): void;
  /** Resolves when nothing is queued or running; never rejects. */
  flush(): Promise<void>;
  /** Whether a write is queued or running. */
  pending(): boolean;
}

/**
 * Brings the values for `key` to the backend one at a time and in order; the last one passed is the last one
 * written. A failed write goes to `onError` and does not stop later ones.
 */
export function hxStorageWriter(
  backend: HxStorageBackend,
  key: string,
  options: HxStorageWriterOptions = {},
): HxStorageWriter {
  let queued: { readonly value: Record<string, unknown> } | null = null;
  let running = false;
  let idle = Promise.resolve();

  const report = (error: unknown): void => {
    try {
      if (options.onError) options.onError(error);
      else console.error(error);
    } catch (thrown) {
      console.error(thrown); // an `onError` that throws must not stop the writer
    }
  };

  const drain = async (): Promise<void> => {
    while (queued) {
      const { value } = queued;
      queued = null;
      try {
        await backend.write(key, value);
        options.onWritten?.();
      } catch (error) {
        report(error);
      }
    }
    running = false;
  };

  return {
    write: (value) => {
      queued = { value };
      if (running) return;
      running = true;
      idle = drain();
    },
    flush: () => idle,
    pending: () => running,
  };
}
