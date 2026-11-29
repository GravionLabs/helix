import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import setup from './helpers/temp-dir-global';

describe('temp dir guard (#1301)', () => {
  it('runs every spec with its temp dir below the root of the run', () => {
    expect(basename(tmpdir())).toMatch(/^helix-vitest-/);
  });

  it('removes the root with everything left in it and restores the variables', () => {
    const before = { ...process.env };
    const teardown = setup();
    const root = tmpdir();
    let leftover = '';
    try {
      leftover = mkdtempSync(join(tmpdir(), 'leftover-'));
      expect([process.env['TEMP'], process.env['TMP']]).toEqual([root, root]);
    } finally {
      teardown();
    }
    expect(leftover.startsWith(root)).toBe(true);
    expect(existsSync(root)).toBe(false);
    for (const name of ['TMPDIR', 'TEMP', 'TMP']) expect(process.env[name]).toBe(before[name]);
  });
});
