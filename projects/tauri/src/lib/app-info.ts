import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import {
  channelOfVersion,
  HX_APP_INFO,
  type HxAppInfo,
  type HxChannel,
} from '@gravionlabs/helix-app';
import { isTauri } from './update-backend';

/** Read the bundle identifier from Tauri (`getIdentifier`); outside Tauri it resolves to `fallback`. */
export async function readTauriIdentifier(fallback = ''): Promise<string> {
  if (!isTauri()) return fallback;
  try {
    const { getIdentifier } = await import('@tauri-apps/api/app');
    return await getIdentifier();
  } catch {
    return fallback;
  }
}

/**
 * Provide `HX_APP_INFO` with the version and channel of the running Tauri app. An app initializer reads
 * them, so Angular has them before the first render. The channel is `options.channel` when given, else
 * `rc` for a bundle identifier ending in `.rc` or an `-rc` version, else `stable`. Outside Tauri, or when
 * a call fails, the version is `fallbackVersion` and the channel `options.channel ?? 'stable'`.
 *
 * Initializers run in provider order: one that calls `HxUpdateService.start()` comes after this provider.
 */
export function provideTauriAppInfo(
  options: { channel?: HxChannel; fallbackVersion?: string } = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: HX_APP_INFO,
      useFactory: (): HxAppInfo => ({
        version: options.fallbackVersion ?? '',
        channel: options.channel ?? 'stable',
      }),
    },
    provideAppInitializer(async () => {
      // The object is this provider's own: filled here once, read-only for everyone else.
      const info: { -readonly [K in keyof HxAppInfo]: HxAppInfo[K] } = inject(HX_APP_INFO);
      if (!isTauri()) return;
      try {
        const { getIdentifier, getVersion } = await import('@tauri-apps/api/app');
        const [version, identifier] = await Promise.all([getVersion(), getIdentifier()]);
        info.version = version;
        info.channel =
          options.channel ?? (identifier.endsWith('.rc') ? 'rc' : channelOfVersion(version));
      } catch {
        // The fallback stays; a failed read never fails the bootstrap.
      }
    }),
  ]);
}
