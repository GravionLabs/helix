import * as api from './public-api';

describe('@gravionlabs/helix-tauri', () => {
  it('exports its version', () => {
    expect(api.HELIX_TAURI_VERSION).toBe('0.1.0');
  });

  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
      'HELIX_TAURI_VERSION',
      'HX_IPC_CHANNEL',
      'HX_IPC_INVOKE',
      'HX_IPC_LISTEN',
      'HxCommandError',
      'HxIpcRegistry',
      'HxUnansweredCommandError',
      'defaultReleaseNotesBackend',
      'defaultUpdateBackend',
      'defaultZoomBackend',
      'detectHxOs',
      'eventSignal',
      'hxSampleBackend',
      'isHxCommandError',
      'isTauri',
      'provideHxIpc',
      'provideHxTauriStorage',
      'provideHxTauriZoom',
      'providePlatform',
      'provideTauriAppInfo',
      'provideTauriReleaseNotes',
      'provideTauriUpdater',
      'readTauriIdentifier',
      'readTauriVersion',
      'tauriReleaseNotesBackend',
      'tauriStorageBackend',
      'tauriUpdateBackend',
      'tauriZoomBackend',
    ]);
  });
});
