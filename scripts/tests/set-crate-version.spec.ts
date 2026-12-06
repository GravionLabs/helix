import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs script without types
import { setLockVersion, setManifestVersion } from '../set-crate-version.mjs';

const toml = `[workspace]
members = ["projects/tauri/crate"]

[workspace.package]
version = "0.0.0"
edition = "2021"

[workspace.dependencies]
serde = { version = "1" }
`;

const lock = `[[package]]
name = "serde"
version = "1.0.1"

[[package]]
name = "tauri-plugin-helix"
version = "0.0.0"
dependencies = [
 "tauri",
]

[[package]]
name = "zzz"
version = "2.0.0"
`;

describe('set-crate-version', () => {
  it('writes the version into the workspace package and the lock entry only', () => {
    const t = setManifestVersion(toml, '22.4.0');
    const l = setLockVersion(lock, '22.4.0');
    expect(t).toBe(toml.replace('version = "0.0.0"', 'version = "22.4.0"'));
    expect(l).toBe(
      lock.replace(
        'name = "tauri-plugin-helix"\nversion = "0.0.0"',
        'name = "tauri-plugin-helix"\nversion = "22.4.0"',
      ),
    );
  });

  it('writes a pre-release unchanged', () => {
    expect(setManifestVersion(toml, '22.4.0-rc.1')).toContain('version = "22.4.0-rc.1"');
    expect(setLockVersion(lock, '22.4.0-rc.1')).toContain('version = "22.4.0-rc.1"');
  });

  it('is idempotent and rejects a non-version', () => {
    const t = setManifestVersion(toml, '22.4.0');
    expect(setManifestVersion(t, '22.4.0')).toBe(t);
    const l = setLockVersion(lock, '22.4.0');
    expect(setLockVersion(l, '22.4.0')).toBe(l);
    expect(() => setManifestVersion(toml, 'abc')).toThrow('not a semantic version');
    expect(() => setLockVersion(lock, 'abc')).toThrow('not a semantic version');
  });
});
