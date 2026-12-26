import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const lockfile = readFileSync(join(__dirname, '../../pnpm-lock.yaml'), 'utf8');

/** Every version of `name` the lockfile resolves, from the keys of its `packages` and `snapshots`. */
function lockedVersions(name: string): string[] {
  const keys = lockfile.matchAll(new RegExp(`^  '?${name}@(\\d+\\.\\d+\\.\\d+)`, 'gm'));
  return [...new Set(Array.from(keys, (key) => key[1]))];
}

/** The locked versions of `name` older than `floor`; fails when the lockfile has no version of it at all. */
function versionsBelow(name: string, floor: string): string[] {
  const versions = lockedVersions(name);
  expect(versions).not.toEqual([]);
  return versions.filter((v) => v.localeCompare(floor, undefined, { numeric: true }) < 0);
}

describe('security floors of transitive dependencies', () => {
  // Older releases overflow the stack or take quadratic time on deeply nested documents (#1770).
  it('resolves no domutils below 4.1.0', () => {
    expect(versionsBelow('domutils', '4.1.0')).toEqual([]);
  });

  // css-select 6 loads domutils 4, but its default adapter then has no `isTag` (#1770).
  it('resolves no css-select below 7.0.0', () => {
    expect(versionsBelow('css-select', '7.0.0')).toEqual([]);
  });
});
