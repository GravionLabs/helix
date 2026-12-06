import { InjectionToken } from '@angular/core';
import type { HxSettingsStore, HxSettingsStoreOptions } from '@gravionlabs/helix-app';
import type { HxColorMode, HxDensity } from '@gravionlabs/helix-ui';

/** The settings of the demo that survive a reload: the values of the Appearance page. */
export interface DemoSettingsValue {
  readonly mode: HxColorMode;
  readonly uiFontFamily: string;
  readonly uiFontSize: number;
  readonly density: HxDensity | null;
}

export const DemoSettings = new InjectionToken<HxSettingsStore<DemoSettingsValue>>('DemoSettings');

/** The demo starts light, as it always did. */
export const DEMO_SETTINGS_DEFAULTS: DemoSettingsValue = {
  mode: 'light',
  uiFontFamily: '',
  uiFontSize: 14,
  density: null,
};

const MODES: readonly unknown[] = ['light', 'dark', 'system'];

export function sanitizeDemoSettings(raw: unknown, defaults: DemoSettingsValue): DemoSettingsValue {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const size = value['uiFontSize'];
  return {
    mode: MODES.includes(value['mode']) ? (value['mode'] as HxColorMode) : defaults.mode,
    uiFontFamily:
      typeof value['uiFontFamily'] === 'string' ? value['uiFontFamily'] : defaults.uiFontFamily,
    uiFontSize:
      typeof size === 'number' && Number.isFinite(size) && size >= 10 && size <= 24
        ? size
        : defaults.uiFontSize,
    density:
      value['density'] === 'comfortable' || value['density'] === 'compact'
        ? value['density']
        : null,
  };
}

export const DEMO_SETTINGS_OPTIONS: HxSettingsStoreOptions<DemoSettingsValue> = {
  token: DemoSettings,
  defaults: DEMO_SETTINGS_DEFAULTS,
  sanitize: sanitizeDemoSettings,
  key: 'helix-demo.settings',
};
