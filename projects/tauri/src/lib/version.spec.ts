import { readTauriVersion } from './version';

describe('readTauriVersion', () => {
  it('resolves to the fallback outside Tauri', async () => {
    expect(await readTauriVersion('0.0.0')).toBe('0.0.0');
    expect(await readTauriVersion()).toBe('');
  });
});
