import * as api from './public-api';

describe('@gravionlabs/helix-tauri', () => {
  it('exports its version', () => {
    expect(api.HELIX_TAURI_VERSION).toBe('0.1.0');
  });

  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
      'HELIX_TAURI_VERSION',
      'defaultUpdateBackend',
      'detectHxOs',
      'isTauri',
      'providePlatform',
      'provideTauriUpdater',
      'readTauriVersion',
      'tauriUpdateBackend',
    ]);
  });
});
