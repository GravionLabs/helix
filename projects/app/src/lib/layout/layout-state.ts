import {
  computed,
  type EnvironmentProviders,
  ErrorHandler,
  inject,
  Injectable,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
  untracked,
} from '@angular/core';
import { HX_STORAGE_BACKEND } from '../storage/storage-backend';
import type { HxStorageBackend } from '../storage/storage-model';
import { type HxStorageWriter, hxStorageWriter } from '../storage/storage-writer';

/** The layout of the app frame; sizes are in pixels. */
export interface HxLayout {
  readonly sidebarWidth: number;
  /** Whether the sidebar is collapsed. */
  readonly collapsed: boolean;
  /** The id of the active view. */
  readonly activeId: string | null;
  readonly bottomOpen: boolean;
  readonly bottomHeight: number;
  /** Whether the right panel is open. */
  readonly panelOpen: boolean;
  readonly panelWidth: number;
  /** The id of the view of the right panel. */
  readonly panelId: string | null;
}

export interface HxLayoutStateOptions {
  /** The layout while nothing is stored. */
  readonly defaults?: Partial<HxLayout>;
  /** The key of the document in the backend. By default `layout`. */
  readonly key?: string;
  /** By default `HX_STORAGE_BACKEND`. */
  readonly backend?: HxStorageBackend;
}

const DEFAULTS: HxLayout = {
  sidebarWidth: 260,
  collapsed: false,
  activeId: null,
  bottomOpen: false,
  bottomHeight: 200,
  panelOpen: false,
  panelWidth: 320,
  panelId: null,
};

/**
 * The layout of the app frame as signals, remembered in a storage backend. `provideHxLayoutState` creates and
 * loads it. A value that is not valid (a size that is not a positive, finite number) changes nothing.
 */
@Injectable({ providedIn: 'root', useFactory: () => new HxLayoutState({}) })
export class HxLayoutState {
  private readonly state: ReturnType<typeof signal<HxLayout>>;
  private readonly errorHandler = inject(ErrorHandler);
  private readonly backend: HxStorageBackend;
  private readonly key: string;
  private readonly writer: HxStorageWriter;

  private loading: Promise<void> | null = null;
  private loaded = false;
  /** What was changed before the stored layout was read; it wins over the stored one. */
  private held: Partial<HxLayout> | null = null;
  private reported = false;
  /** Whether the last write failed. */
  private failed = false;

  readonly sidebarWidth = computed(() => this.state().sidebarWidth);
  readonly collapsed = computed(() => this.state().collapsed);
  readonly activeId = computed(() => this.state().activeId);
  readonly bottomOpen = computed(() => this.state().bottomOpen);
  readonly bottomHeight = computed(() => this.state().bottomHeight);
  readonly panelOpen = computed(() => this.state().panelOpen);
  readonly panelWidth = computed(() => this.state().panelWidth);
  readonly panelId = computed(() => this.state().panelId);

  /** Use `provideHxLayoutState`; without it the root instance has the defaults and the default backend. */
  // oxlint-disable-next-line @angular-eslint/prefer-inject -- the options are not an injectable
  constructor(options: HxLayoutStateOptions) {
    this.state = signal<HxLayout>({
      ...DEFAULTS,
      ...validValues(options.defaults ?? {}),
    });
    this.backend = options.backend ?? inject(HX_STORAGE_BACKEND);
    this.key = options.key ?? 'layout';
    this.writer = hxStorageWriter(this.backend, this.key, {
      onError: (error) => {
        this.failed = true;
        this.report(error);
      },
      onWritten: () => {
        this.failed = false;
      },
    });
  }

  setSidebarWidth(sidebarWidth: number): void {
    this.patch({ sidebarWidth });
  }

  setCollapsed(collapsed: boolean): void {
    this.patch({ collapsed });
  }

  setActiveId(activeId: string | null): void {
    this.patch({ activeId });
  }

  setBottomOpen(bottomOpen: boolean): void {
    this.patch({ bottomOpen });
  }

  setBottomHeight(bottomHeight: number): void {
    this.patch({ bottomHeight });
  }

  setPanelOpen(panelOpen: boolean): void {
    this.patch({ panelOpen });
  }

  setPanelWidth(panelWidth: number): void {
    this.patch({ panelWidth });
  }

  setPanelId(panelId: string | null): void {
    this.patch({ panelId });
  }

  /** Changes several values with one write. */
  patch(values: Partial<HxLayout>): void {
    untracked(() => {
      const valid = validValues(values);
      const changed = this.apply(valid);
      if (this.loaded) {
        if (changed) this.write();
      } else if (Object.keys(valid).length > 0) {
        this.held = { ...this.held, ...valid };
      }
    });
  }

  /** Whether the stored layout was read; `load()` resolves when it is. */
  isLoaded(): boolean {
    return this.loaded;
  }

  /** Reads the stored layout, once; never rejects. */
  load(): Promise<void> {
    return (this.loading ??= this.read());
  }

  /** Resolves when everything is written; never rejects. */
  async flush(): Promise<void> {
    await this.load();
    while (this.writer.pending()) await this.writer.flush();
  }

  /** Flushes, and says whether the last write reached the backend; never rejects. */
  async saved(): Promise<boolean> {
    await this.flush();
    return !this.failed;
  }

  private async read(): Promise<void> {
    try {
      const document = await this.backend.read(this.key);
      if (document.state === 'ok') this.apply({ ...validValues(document.value), ...this.held });
    } catch (error) {
      this.report(error);
    }
    this.loaded = true;
    if (this.held) this.write();
    this.held = null;
  }

  /** Whether a value has changed. */
  private apply(values: Partial<HxLayout>): boolean {
    const current = untracked(this.state);
    const changed = LAYOUT_KEYS.some((key) => key in values && values[key] !== current[key]);
    if (changed) this.state.set({ ...current, ...values });
    return changed;
  }

  private write(): void {
    this.writer.write({ ...untracked(this.state) });
  }

  /** The user cannot do anything about it, so only the first error is reported. */
  private report(error: unknown): void {
    if (this.reported) return;
    this.reported = true;
    this.errorHandler.handleError(error);
  }
}

/**
 * Provides `HxLayoutState` and loads the stored layout before the first render. Belongs in the application
 * config: app initializers run for the root injector only.
 *
 * ```ts
 * providers: [provideHxLayoutState({ defaults: { sidebarWidth: 300, activeId: 'files' } })]
 * ```
 */
export function provideHxLayoutState(options: HxLayoutStateOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: HxLayoutState, useFactory: () => new HxLayoutState(options) },
    provideAppInitializer(() => inject(HxLayoutState).load()),
  ]);
}

const LAYOUT_KEYS = Object.keys(DEFAULTS) as (keyof HxLayout)[];

/** The values of the layout that have the right type; sizes must be positive and finite. */
function validValues(
  raw: Readonly<Record<string, unknown>> | Partial<HxLayout>,
): Partial<HxLayout> {
  const values = raw as Readonly<Record<string, unknown>>;
  return Object.fromEntries(
    LAYOUT_KEYS.filter((key) => isValid(key, values[key])).map((key) => [key, values[key]]),
  );
}

function isValid(key: keyof HxLayout, value: unknown): boolean {
  switch (key) {
    case 'sidebarWidth':
    case 'bottomHeight':
    case 'panelWidth':
      return typeof value === 'number' && Number.isFinite(value) && value > 0;
    case 'collapsed':
    case 'bottomOpen':
    case 'panelOpen':
      return typeof value === 'boolean';
    case 'activeId':
    case 'panelId':
      return value === null || typeof value === 'string';
  }
}
