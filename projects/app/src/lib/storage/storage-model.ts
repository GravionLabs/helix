/** What is stored under a key; `damaged`: something is stored, but it is no JSON object. */
export type HxStorageRead =
  | { readonly state: 'missing' }
  | { readonly state: 'ok'; readonly value: Record<string, unknown> }
  | { readonly state: 'damaged' };

/** Keeps one JSON document (an object) per key. */
export interface HxStorageBackend {
  read(key: string): Promise<HxStorageRead>;
  /** Replaces the document; rejects when it cannot be stored. */
  write(key: string, value: Record<string, unknown>): Promise<void>;
  /** Reports a change of the document made by someone else; the returned function stops it. */
  watch?(key: string, listener: () => void): () => void;
}

/** Reads the stored text of a document; `null` is an absent one. */
export function parseStored(text: string | null): HxStorageRead {
  if (text === null) return { state: 'missing' };
  try {
    const value: unknown = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? { state: 'ok', value: value as Record<string, unknown> }
      : { state: 'damaged' };
  } catch {
    return { state: 'damaged' };
  }
}
