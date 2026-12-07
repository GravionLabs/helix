/** What the updater found: a newer version. */
export interface HxUpdateInfo {
  readonly version: string;
  readonly notes: string | null;
  readonly date: string | null;
}

/**
 * What the update service needs from its host, behind an interface, so tests and web builds need no Tauri.
 * The default is `noopUpdateBackend`; a Tauri app adds `provideTauriUpdater()`.
 */
export interface HxUpdateBackend {
  /** `null` when the app is current. */
  check(): Promise<HxUpdateInfo | null>;
  /**
   * Download and install the update found by the last `check()`. `onProgress` gets the percent (0 to 100)
   * while it downloads, or `null` when the size is unknown.
   */
  install(onProgress?: (percent: number | null) => void): Promise<void>;
  /** Restart into the new version. */
  relaunch(): Promise<void>;
}

/** The backend of a web build: never finds an update, never throws. */
export const noopUpdateBackend: HxUpdateBackend = {
  check: () => Promise.resolve(null),
  install: () => Promise.resolve(),
  relaunch: () => Promise.resolve(),
};
