import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// globalSetup (#1301): one temp root per vitest run. Workers and the processes they start create their temp files below
// it, so the teardown also removes what a test leaves behind. A spec still removes its own temp directories.
// os.tmpdir() reads TMPDIR on Linux and macOS, TEMP and TMP on Windows.
const TEMP_VARIABLES = ['TMPDIR', 'TEMP', 'TMP'];

export default function setup(): () => void {
  const root = mkdtempSync(join(tmpdir(), 'helix-vitest-'));
  const before = TEMP_VARIABLES.map((name) => [name, process.env[name]] as const);
  for (const name of TEMP_VARIABLES) process.env[name] = root;
  return () => {
    for (const [name, value] of before) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  };
}
