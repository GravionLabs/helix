import {
  computed,
  DestroyRef,
  type EnvironmentProviders,
  ErrorHandler,
  inject,
  Injectable,
  makeEnvironmentProviders,
  provideAppInitializer,
  provideEnvironmentInitializer,
  signal,
  untracked,
} from '@angular/core';
import { HxCommandRegistry } from '../commands/command-registry';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import type { HxStorageBackend } from '../storage/storage-model';
import { type HxStorageWriter, hxStorageWriter } from '../storage/storage-writer';
import { HX_ZOOM_BACKEND, type HxZoomBackend } from './zoom-backend';

export interface HxZoomOptions {
  /** The lowest zoom in percent. By default 50. */
  readonly min?: number;
  /** The highest zoom in percent. By default 200. */
  readonly max?: number;
  /** What `zoomIn()` and `zoomOut()` change, in percent. By default 10. */
  readonly step?: number;
  /** The zoom of `reset()` and while nothing is stored, in percent. By default 100. */
  readonly reset?: number;
  /** The key of the document in the storage. By default `zoom`. */
  readonly key?: string;
  /** By default `HX_STORAGE_BACKEND`. */
  readonly storage?: HxStorageBackend;
  /** Register the commands `view.zoomIn`, `view.zoomOut` and `view.zoomReset`. By default `true`. */
  readonly commands?: boolean;
}

/** The id of the command that zooms in; default shortcut `Mod+=`. */
export const HX_ZOOM_IN_COMMAND = 'view.zoomIn';
/** The id of the command that zooms out; default shortcut `Mod+-`. */
export const HX_ZOOM_OUT_COMMAND = 'view.zoomOut';
/** The id of the command that resets the zoom; default shortcut `Mod+0`. */
export const HX_ZOOM_RESET_COMMAND = 'view.zoomReset';

/**
 * The zoom of the app in percent, remembered in a storage backend and applied through `HX_ZOOM_BACKEND`.
 * It listens to no keys: the zoom commands carry the shortcuts. `provideHxZoom` creates and loads it.
 */
@Injectable({ providedIn: 'root', useFactory: () => new HxZoom({}) })
export class HxZoom {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly resetValue: number;

  private readonly state;
  private readonly errorHandler = inject(ErrorHandler);
  private readonly zoomBackend: HxZoomBackend = inject(HX_ZOOM_BACKEND);
  private readonly storage: HxStorageBackend;
  private readonly key: string;
  private readonly writer: HxStorageWriter;

  private loading: Promise<void> | null = null;
  private loaded = false;
  /** Whether the value was set before the stored one was read; it wins over the stored one. */
  private held = false;
  private reported = false;

  /** The zoom in percent. */
  readonly value;
  readonly canZoomIn;
  readonly canZoomOut;

  /** Use `provideHxZoom`; without it the root instance has the defaults and the default storage. */
  // oxlint-disable-next-line @angular-eslint/prefer-inject -- the options are not an injectable
  constructor(options: HxZoomOptions) {
    this.min = options.min ?? 50;
    this.max = options.max ?? 200;
    this.step = options.step ?? 10;
    this.resetValue = this.clamp(options.reset ?? 100);
    this.storage = options.storage ?? inject(HX_STORAGE_BACKEND);
    this.key = options.key ?? 'zoom';
    this.writer = hxStorageWriter(this.storage, this.key, {
      onError: (error) => this.report(error),
    });
    this.state = signal(this.resetValue);
    this.value = this.state.asReadonly();
    this.canZoomIn = computed(() => this.state() < this.max);
    this.canZoomOut = computed(() => this.state() > this.min);
  }

  zoomIn(): void {
    this.set(untracked(this.state) + this.step);
  }

  zoomOut(): void {
    this.set(untracked(this.state) - this.step);
  }

  reset(): void {
    this.set(this.resetValue);
  }

  /** Sets the zoom, rounded to whole percent and kept between `min` and `max`. A value that is no number is ignored. */
  set(percent: number): void {
    if (typeof percent !== 'number' || Number.isNaN(percent)) return;
    untracked(() => {
      const value = this.clamp(percent);
      if (!this.loaded) this.held = true;
      if (value === this.state()) return;
      this.state.set(value);
      this.push(value);
    });
  }

  /** Whether the stored zoom was read. */
  isLoaded(): boolean {
    return this.loaded;
  }

  /** Reads the stored zoom and applies it, once; never rejects. */
  load(): Promise<void> {
    return (this.loading ??= this.read());
  }

  /** Resolves when everything is written; never rejects. */
  async flush(): Promise<void> {
    await this.load();
    while (this.writer.pending()) await this.writer.flush();
  }

  private async read(): Promise<void> {
    let stored = this.resetValue;
    try {
      const document = await this.storage.read(this.key);
      if (document.state === 'ok') {
        const raw = document.value['value'];
        stored =
          typeof raw === 'number' && Number.isFinite(raw) ? this.clamp(raw) : this.resetValue;
      }
    } catch (error) {
      this.report(error);
    }
    this.loaded = true;
    if (this.held) {
      this.writer.write({ value: untracked(this.state) });
    } else {
      this.state.set(stored);
    }
    this.held = false;
    this.apply(untracked(this.state));
  }

  private push(value: number): void {
    if (!this.loaded) return; // `read` applies and writes the value that was set meanwhile
    this.apply(value);
    this.writer.write({ value });
  }

  private apply(value: number): void {
    try {
      const result = this.zoomBackend.apply(value);
      if (result) result.catch((error: unknown) => this.report(error));
    } catch (error) {
      this.report(error);
    }
  }

  private clamp(percent: number): number {
    return Math.min(this.max, Math.max(this.min, Math.round(percent)));
  }

  /** The user cannot do anything about it, so only the first error is reported. */
  private report(error: unknown): void {
    if (this.reported) return;
    this.reported = true;
    this.errorHandler.handleError(error);
  }
}

/**
 * Provides `HxZoom` and applies the remembered zoom before the first render. Belongs in the application
 * config: app initializers run for the root injector only.
 *
 * ```ts
 * providers: [provideHxZoom({ min: 70, max: 160 })]
 * ```
 */
export function provideHxZoom(options: HxZoomOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: HxZoom, useFactory: () => new HxZoom(options) },
    provideAppInitializer(() => inject(HxZoom).load()),
    ...(options.commands === false
      ? []
      : [provideEnvironmentInitializer(() => registerZoomCommands())]),
  ]);
}

function registerZoomCommands(): void {
  const zoom = inject(HxZoom);
  const registry = inject(HxCommandRegistry);
  const group = 'View';
  const unregister = [
    registry.register({
      id: HX_ZOOM_IN_COMMAND,
      title: 'Zoom In',
      group,
      enabled: () => zoom.canZoomIn(),
      shortcut: 'Mod+=',
      run: () => zoom.zoomIn(),
    }),
    registry.register({
      id: HX_ZOOM_OUT_COMMAND,
      title: 'Zoom Out',
      group,
      enabled: () => zoom.canZoomOut(),
      shortcut: 'Mod+-',
      run: () => zoom.zoomOut(),
    }),
    registry.register({
      id: HX_ZOOM_RESET_COMMAND,
      title: 'Reset Zoom',
      group,
      shortcut: 'Mod+0',
      run: () => zoom.reset(),
    }),
  ];
  inject(DestroyRef).onDestroy(() => unregister.forEach((fn) => fn()));
}
