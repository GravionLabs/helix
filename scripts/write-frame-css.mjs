#!/usr/bin/env node
/**
 * Writes `frame.css`, the obsolete name of helix-app's `workbench.css` (ADR 0041), with the same rules. A copy and not
 * an `@import`, so that an app which reads the file finds the rules in it.
 *
 * Run after `workbench.css` is in the dist dir: `node scripts/write-frame-css.mjs dist/app`
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [distDir] = process.argv.slice(2);
if (!distDir) {
  console.error('usage: write-frame-css.mjs <dist-dir>');
  process.exit(1);
}

const NOTE =
  '/* @deprecated frame.css is the old name of workbench.css and is removed after five releases. */\n';

writeFileSync(join(distDir, 'frame.css'), NOTE + readFileSync(join(distDir, 'workbench.css'), 'utf8'));
