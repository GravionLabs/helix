import { isTauri } from './update-backend';

/** Read the version from Tauri (`getVersion`); outside Tauri it resolves to `fallback`. */
export async function readTauriVersion(fallback = ''): Promise<string> {
  if (!isTauri()) return fallback;
  try {
    const { getVersion } = await import('@tauri-apps/api/app');
    return await getVersion();
  } catch {
    return fallback;
  }
}
