import * as api from './public-api';

describe('@gravionlabs/helix-app', () => {
  it('exports its version', () => {
    expect(api.HELIX_DESKTOP_VERSION).toBe('0.1.0');
  });

  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
      'HELIX_DESKTOP_VERSION',
      'HX_BOTTOM_BAR_MAX_ITEMS',
      'HX_SETTINGS_GROUP_APPEARANCE',
      'HX_SETTINGS_GROUP_GENERAL',
      'HX_SETTINGS_PAGE_APPEARANCE',
      'HX_WINDOW_MIN_HEIGHT',
      'HX_WINDOW_MIN_WIDTH',
      'HxActivityBar',
      'HxAppShell',
      'HxAppToolbar',
      'HxBottomBar',
      'HxMobileShell',
      'HxSettingItemTemplate',
      'HxSettingsRegistry',
      'HxSettingsView',
      'HxStatusBar',
      'HxStatusItem',
      'HxStatusPopover',
      'HxStatusVersion',
      'HxStatusZoom',
      'getHxPlatform',
      'getHxPlatformKind',
      'hxFilterSettings',
      'provideHxSettings',
      'setHxPlatform',
    ]);
  });
});
