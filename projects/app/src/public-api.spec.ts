import * as api from './public-api';

describe('@gravionlabs/helix-app', () => {
  it('exports its version', () => {
    expect(api.HELIX_DESKTOP_VERSION).toBe('0.1.0');
  });

  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
      'HELIX_DESKTOP_VERSION',
      'HX_BOTTOM_BAR_MAX_ITEMS',
      'HX_EDITOR_TABS_OPTIONS',
      'HX_PALETTE_MODE_COMMANDS',
      'HX_PALETTE_RECENT_LIMIT',
      'HX_SETTINGS_GROUP_APPEARANCE',
      'HX_SETTINGS_GROUP_GENERAL',
      'HX_SETTINGS_PAGE_APPEARANCE',
      'HX_WINDOW_MIN_HEIGHT',
      'HX_WINDOW_MIN_WIDTH',
      'HxCommandPalette',
      'HxCommandRegistry',
      'HxEditorArea',
      'HxEditorEmptyTemplate',
      'HxEditorSplitExtent',
      'HxEditorTabTemplate',
      'HxEditorTabs',
      'HxPaletteRegistry',
      'HxSettingItemTemplate',
      'HxSettingsRegistry',
      'HxSettingsView',
      'HxShortcutRegistry',
      'HxViewOutlet',
      'getHxPlatform',
      'getHxPlatformKind',
      'hxAccelerator',
      'hxEditorGroupIds',
      'hxEffectiveBindings',
      'hxFilterSettings',
      'hxFindConflicts',
      'hxMobileViews',
      'hxRemoveEditorGroup',
      'hxResizeEditorSizes',
      'hxSanitizeBindings',
      'hxSetEditorSplitSizes',
      'hxShortcutSettingsSections',
      'hxSplitEditorGroup',
      'hxViewContent',
      'hxViewsFor',
      'isHxEditorLayout',
      'parseHxEditorState',
      'provideHxCommandPalette',
      'provideHxEditorTabs',
      'provideHxSettings',
      'provideHxShortcuts',
      'setHxPlatform',
    ]);
  });
});
