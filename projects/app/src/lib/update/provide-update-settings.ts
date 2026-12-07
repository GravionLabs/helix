import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  type EnvironmentProviders,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  PLATFORM_ID,
  provideEnvironmentInitializer,
  signal,
} from '@angular/core';
import { HX_APP_INFO } from '../app-info';
import type { HxSettingsSection } from '../settings/settings-model';
import { HX_SETTINGS_GROUP_GENERAL, HxSettingsRegistry } from '../settings/settings-registry';
import { HX_UPDATE_AUTO_CHECK, HxUpdateService } from './update.service';

/** The id of the page "Updates" in the group "General". */
export const HX_SETTINGS_PAGE_UPDATES = 'updates';

/** Where the app keeps "Check for updates on start", for an app with a settings store of its own. */
export interface HxUpdateAutoCheckStore {
  readonly get: () => boolean;
  set(value: boolean): void | Promise<void>;
}

/** The texts of the page; each one is optional and defaults to English. */
export interface HxUpdateSettingsTexts {
  readonly title?: string;
  readonly section?: string;
  readonly version?: string;
  readonly channel?: string;
  readonly channelStable?: string;
  readonly channelRc?: string;
  readonly status?: string;
  readonly checking?: string;
  readonly upToDate?: string;
  /** Gets the version: "Update 1.5.0 available". */
  readonly available?: (version: string) => string;
  /** Gets the percent, or `null` while the size is unknown: "Installing 42%". */
  readonly installing?: (percent: number | null) => string;
  /** Gets the message: "Update failed: offline". */
  readonly error?: (message: string) => string;
  readonly checkNow?: string;
  readonly checkNowButton?: string;
  readonly install?: string;
  readonly installButton?: string;
  readonly autoCheck?: string;
  readonly autoCheckDescription?: string;
  readonly autoCheckRcNote?: string;
}

export interface HxUpdateSettingsOptions {
  /** Keeps the toggle in the settings of the app: the page reads and writes only this store. */
  readonly autoCheck?: HxUpdateAutoCheckStore;
  /** Without `autoCheck`: the localStorage key of the toggle. Without both, it lives in memory. */
  readonly storageKey?: string;
  readonly texts?: HxUpdateSettingsTexts;
}

const DEFAULT_TEXTS: Required<HxUpdateSettingsTexts> = {
  title: 'Updates',
  section: 'Updates',
  version: 'Version',
  channel: 'Channel',
  channelStable: 'Stable',
  channelRc: 'RC',
  status: 'Status',
  checking: 'Checking for updates…',
  upToDate: 'Up to date',
  available: (version) => `Update ${version} available`,
  installing: (percent) =>
    percent === null ? 'Installing…' : `Installing ${Math.round(percent)}%`,
  error: (message) => `Update failed: ${message}`,
  checkNow: 'Check for updates',
  checkNowButton: 'Check now',
  install: 'Install update',
  installButton: 'Install and restart',
  autoCheck: 'Check for updates on start',
  autoCheckDescription: 'Look for a new version each time the app starts.',
  autoCheckRcNote: 'An RC build never checks for updates by itself.',
};

/** The value of the toggle, shared by the page and `HX_UPDATE_AUTO_CHECK`. */
const AUTO_CHECK_STORE = new InjectionToken<HxUpdateAutoCheckStore>('HX_UPDATE_AUTO_CHECK_STORE');

/**
 * Registers the page "Updates" in the group "General": version, channel, status, "Check now", "Install and
 * restart" and "Check for updates on start". It also provides `HX_UPDATE_AUTO_CHECK` with the toggle, so
 * `HxUpdateService.start()` honours it.
 *
 * Call it in the root providers of the app: `HxUpdateService` is `providedIn: 'root'` and does not see the
 * providers of a route.
 *
 * ```ts
 * providers: [provideHxSettings(), provideHxUpdateSettings({ storageKey: 'my-app-auto-update' })]
 * ```
 */
export function provideHxUpdateSettings(
  options: HxUpdateSettingsOptions = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: AUTO_CHECK_STORE,
      useFactory: () => options.autoCheck ?? localStore(options.storageKey),
    },
    {
      provide: HX_UPDATE_AUTO_CHECK,
      useFactory: () => {
        const store = inject(AUTO_CHECK_STORE);
        return () => store.get();
      },
    },
    provideEnvironmentInitializer(() => setUp(options)),
  ]);
}

function setUp(options: HxUpdateSettingsOptions): void {
  const t = { ...DEFAULT_TEXTS, ...options.texts };
  const registry = inject(HxSettingsRegistry);
  const service = inject(HxUpdateService);
  const info = inject(HX_APP_INFO);
  const store = inject(AUTO_CHECK_STORE);
  const isRc = () => info.channel === 'rc';

  const status = (): string => {
    const state = service.state();
    switch (state.status) {
      case 'checking':
        return t.checking;
      case 'current':
        return t.upToDate;
      case 'available':
        return t.available(state.update.version);
      case 'installing':
        return t.installing(state.percent);
      case 'error':
        return t.error(state.message);
      default:
        return '';
    }
  };
  const canInstall = (): boolean => {
    const state = service.state();
    return state.status === 'available' || (state.status === 'error' && state.step === 'install');
  };

  const section = (): HxSettingsSection => ({
    id: 'updates',
    title: t.section,
    items: [
      {
        id: 'version',
        kind: 'readonly',
        label: t.version,
        keywords: ['update'],
        value: () => info.version,
      },
      {
        id: 'channel',
        kind: 'readonly',
        label: t.channel,
        keywords: ['release candidate', 'rc'],
        value: () => (isRc() ? t.channelRc : t.channelStable),
      },
      { id: 'status', kind: 'readonly', label: t.status, keywords: ['update'], value: status },
      {
        id: 'check-now',
        kind: 'action',
        label: t.checkNow,
        keywords: ['update'],
        buttonLabel: t.checkNowButton,
        disabled: () => ['checking', 'installing'].includes(service.state().status),
        run: () => service.check({ manual: true }),
      },
      {
        id: 'install',
        kind: 'action',
        label: t.install,
        keywords: ['update', 'restart'],
        buttonLabel: t.installButton,
        disabled: () => !canInstall(),
        run: () => service.installAndRestart(),
      },
      {
        id: 'auto-check',
        kind: 'toggle',
        label: t.autoCheck,
        keywords: ['update', 'startup'],
        get: () => store.get() && !isRc(),
        set: (value) => store.set(value),
        disabled: isRc,
        get description() {
          return isRc() ? t.autoCheckRcNote : t.autoCheckDescription;
        },
      },
    ],
  });

  const unregister = registry.registerPage({
    id: HX_SETTINGS_PAGE_UPDATES,
    group: HX_SETTINGS_GROUP_GENERAL,
    title: t.title,
    sections: () => [section()],
  });
  inject(DestroyRef).onDestroy(unregister);
}

/** The toggle in memory, or in localStorage under `key`; on by default. */
function localStore(key: string | undefined): HxUpdateAutoCheckStore {
  const view = inject(DOCUMENT).defaultView;
  const storage = key && isPlatformBrowser(inject(PLATFORM_ID)) ? view : null;
  let initial = true;
  try {
    const saved = storage?.localStorage.getItem(key!);
    if (saved !== null && saved !== undefined) initial = saved === 'true';
  } catch {
    // blocked storage: start from the default
  }
  const value = signal(initial);
  return {
    get: value,
    set: (next) => {
      value.set(next);
      try {
        storage?.localStorage.setItem(key!, String(next));
      } catch {
        // storage full or blocked: the choice just does not survive a reload
      }
    },
  };
}
