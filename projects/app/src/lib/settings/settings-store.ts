import {
  computed,
  DestroyRef,
  type EnvironmentProviders,
  inject,
  type InjectionToken,
  makeEnvironmentProviders,
  provideAppInitializer,
  type Signal,
  signal,
  untracked,
} from '@angular/core';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import type { HxStorageBackend } from '../storage/storage-model';
import { type HxStorageWriter, hxStorageWriter } from '../storage/storage-writer';

export interface HxSettingsStoreOptions<T extends object> {
  /** What the app injects to get the store. */
  readonly token: InjectionToken<HxSettingsStore<T>>;
  readonly defaults: NoInfer<T>;
  /** Makes valid settings of anything: a stored document, a changed object, or `undefined` when nothing is stored. */
  readonly sanitize: (raw: unknown, defaults: NoInfer<T>) => NoInfer<T>;
  /** The key of the document in the backend. By default `settings`. */
  readonly key?: string;
  /** By default `HX_STORAGE_BACKEND`. */
  readonly backend?: HxStorageBackend;
  /** Reads the settings from an older place; called once, when nothing is stored at the start. */
  readonly legacy?: () => unknown;
}

/**
 * The settings of an app as signals, kept as one document of a storage backend. `provideHxSettingsStore`
 * creates and loads it. A document that is damaged or cannot be read is never overwritten.
 */
export class HxSettingsStore<T extends object> {
  private readonly state: ReturnType<typeof signal<T>>;
  private readonly loadedState = signal(false);
  private readonly damagedState = signal(false);
  private readonly errorState = signal<unknown>(null);
  private readonly selected = new Map<keyof T, Signal<unknown>>();
  private readonly key: string;
  private readonly writer: HxStorageWriter;

  private loading: Promise<void> | null = null;
  /** Handles the reports of the backend; `null` while there is none. */
  private syncing: Promise<void> | null = null;
  /** The backend reported a change that is not read yet. */
  private reported = false;
  /** The document is being read, or was never read: changes wait in `held` instead of being written. */
  private reading = true;
  private held: Partial<T> | null = null;
  /** The document must not be overwritten: the last read found it damaged or failed. */
  private blocked = false;
  /** It was damaged at the start: blocked until the app restarts. */
  private locked = false;

  /** All settings. */
  readonly value: Signal<T>;
  /** Whether `load()` has ended. */
  readonly loaded = this.loadedState.asReadonly();
  /** The stored document is no JSON object; changes are not written. */
  readonly damaged = this.damagedState.asReadonly();
  /** What the last read or write failed with; `null` after a later one succeeded. */
  readonly error = this.errorState.asReadonly();

  /** Use `provideHxSettingsStore`. */
  constructor(
    private readonly options: HxSettingsStoreOptions<T>,
    private readonly backend: HxStorageBackend,
    private readonly destroyRef: DestroyRef,
  ) {
    this.key = options.key ?? 'settings';
    this.state = signal<T>(options.defaults);
    this.value = this.state.asReadonly();
    const reporting: HxStorageBackend = {
      read: (key) => backend.read(key),
      write: async (key, value) => {
        await backend.write(key, value);
        this.errorState.set(null);
      },
    };
    this.writer = hxStorageWriter(reporting, this.key, {
      onError: (error) => this.errorState.set(error),
    });
  }

  /** One setting; the same signal for the same key. */
  select<K extends keyof T>(key: K): Signal<T[K]> {
    let selected = this.selected.get(key) as Signal<T[K]> | undefined;
    if (!selected) {
      selected = computed(() => this.state()[key], { equal: same });
      this.selected.set(key, selected);
    }
    return selected;
  }

  set<K extends keyof T>(key: K, value: T[K]): void {
    this.update({ [key]: value } as unknown as Partial<T>);
  }

  /** Changes several settings with one write. */
  update(patch: Partial<T>): void {
    untracked(() => {
      const next = this.sanitize({ ...this.state(), ...patch });
      if (this.reading) this.held = { ...this.held, ...patch } as Partial<T>;
      if (same(next, this.state())) return;
      this.state.set(next);
      if (!this.reading) this.write(next);
    });
  }

  /** Reads the stored settings, once; never rejects. */
  load(): Promise<void> {
    return (this.loading ??= Promise.resolve().then(() => this.start()));
  }

  /** Resolves when everything is written; never rejects. */
  async flush(): Promise<void> {
    await this.load();
    while (this.syncing || this.writer.pending()) {
      await this.syncing;
      await this.writer.flush();
    }
  }

  private async start(): Promise<void> {
    try {
      // before the read, so that no change is missed
      if (!this.destroyRef.destroyed) {
        const stop = this.backend.watch?.(this.key, () => this.report());
        if (stop) this.destroyRef.onDestroy(stop);
      }
    } catch (error) {
      this.errorState.set(error);
    }
    await this.read(true);
    this.loadedState.set(true);
  }

  private report(): void {
    this.reported = true;
    this.syncing ??= this.sync();
  }

  private async sync(): Promise<void> {
    await this.load();
    while (this.reported) {
      while (this.writer.pending()) await this.writer.flush();
      await this.read(false);
    }
    this.syncing = null;
  }

  /** Takes over the stored document and, on top of it, what was changed while it was read. */
  private async read(first: boolean): Promise<void> {
    this.reading = true;
    try {
      let document;
      do {
        this.reported = false;
        document = await this.backend.read(this.key);
      } while (this.reported);

      if (document.state === 'damaged') {
        this.blocked = true;
        if (first) this.locked = true;
        this.damagedState.set(true);
        return;
      }

      const missing = document.state === 'missing';
      const legacy = first && missing ? this.options.legacy?.() : undefined;
      const stored = this.sanitize(document.state === 'ok' ? document.value : legacy);
      const next = this.held ? this.sanitize({ ...stored, ...this.held }) : stored;
      if (!same(next, this.state())) this.state.set(next);
      this.blocked = this.locked;
      if (!this.locked) this.damagedState.set(false);
      if (!first) this.errorState.set(null);
      if (legacy != null || !same(next, stored)) this.write(next);
    } catch (error) {
      this.blocked = true;
      this.errorState.set(error);
    } finally {
      this.reading = false;
      this.held = null;
    }
  }

  private write(value: T): void {
    if (!this.blocked) this.writer.write(value as Record<string, unknown>);
  }

  private sanitize(raw: unknown): T {
    return this.options.sanitize(raw, this.options.defaults);
  }
}

/**
 * Provides an `HxSettingsStore` under `options.token` and loads it before the first render. Belongs in the
 * application config: app initializers run for the root injector only.
 *
 * ```ts
 * export const AppSettings = new InjectionToken<HxSettingsStore<Settings>>('AppSettings');
 * providers: [provideHxSettingsStore({ token: AppSettings, defaults, sanitize })]
 * ```
 */
export function provideHxSettingsStore<T extends object>(
  options: HxSettingsStoreOptions<T>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: options.token,
      useFactory: () =>
        new HxSettingsStore<T>(
          options,
          options.backend ?? inject(HX_STORAGE_BACKEND),
          inject(DestroyRef),
        ),
    },
    provideAppInitializer(() => inject(options.token).load()),
  ]);
}

/** Compares as the backend stores it. */
function same(a: unknown, b: unknown): boolean {
  return Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);
}
