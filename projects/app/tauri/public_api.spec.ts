import * as api from './public_api';
import { HELIX_DESKTOP_TAURI } from './public_api';

describe('@gravionlabs/helix-app/tauri', () => {
  it('is the entry for the Tauri bindings', () => {
    expect(HELIX_DESKTOP_TAURI).toBe(true);
  });

  it('exports exactly these names', () => {
    expect(Object.keys(api).sort()).toEqual([
      'HELIX_DESKTOP_TAURI',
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
