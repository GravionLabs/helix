import * as api from './public_api';
import { HELIX_DESKTOP_TAURI } from './public_api';

describe('@gravionlabs/helix-app/tauri', () => {
  it('is the entry for the Tauri bindings', () => {
    expect(HELIX_DESKTOP_TAURI).toBe(true);
  });

  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
      'HELIX_DESKTOP_TAURI',
      'HX_APP_INFO',
      'HX_UPDATE_BACKEND',
      'HX_UPDATE_BEFORE_INSTALL',
      'HX_UPDATE_CURRENT_MS',
      'HxStatusAppVersion',
      'HxStatusUpdate',
      'HxUpdateService',
      'channelOfVersion',
      'defaultUpdateBackend',
      'detectHxOs',
      'isTauri',
      'noopUpdateBackend',
      'provideHxAppInfo',
      'providePlatform',
      'readTauriVersion',
      'tauriUpdateBackend',
    ]);
  });
});
