import { type HxStorageBackend, parseStored } from './storage-model';

/** The backend of `hxMemoryStorageBackend()`, with what a test needs to play the part of someone else. */
export interface HxMemoryStorageBackend extends Required<HxStorageBackend> {
  /** Changes the document as if from outside (`null` removes it) and reports it to `watch`. */
  changeOutside(key: string, value: Record<string, unknown> | null): void;
  /** Replaces the document by one that is no JSON object and reports it to `watch`. */
  damage(key: string): void;
}

/** Keeps the documents in memory, for tests and the server. `initial` are the documents by key. */
export function hxMemoryStorageBackend(
  initial: Readonly<Record<string, Record<string, unknown>>> = {},
): HxMemoryStorageBackend {
  // kept as text, so nobody shares an object with the backend
  const documents = new Map<string, string>();
  for (const [key, value] of Object.entries(initial)) documents.set(key, JSON.stringify(value));
  const watchers = new Set<{ readonly key: string; readonly listener: () => void }>();

  const setOutside = (key: string, text: string | null): void => {
    if (text === null) documents.delete(key);
    else documents.set(key, text);
    for (const watcher of watchers) if (watcher.key === key) watcher.listener();
  };

  return {
    read: async (key) => parseStored(documents.get(key) ?? null),
    write: async (key, value) => {
      documents.set(key, JSON.stringify(value));
    },
    watch: (key, listener) => {
      const watcher = { key, listener };
      watchers.add(watcher);
      return () => watchers.delete(watcher);
    },
    changeOutside: (key, value) => setOutside(key, value && JSON.stringify(value)),
    damage: (key) => setOutside(key, '{'),
  };
}
