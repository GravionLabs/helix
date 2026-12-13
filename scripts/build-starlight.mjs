#!/usr/bin/env node
// Copies the plain-file Starlight theme package (projects/starlight) to dist/starlight; it has no build of its own,
// like projects/lint (ADR 0009). The fixture site and the installed node_modules stay behind (#1618).
// Usage: node scripts/build-starlight.mjs [<src> <out>]
import { cpSync, rmSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Top-level entries of the package dir that are not part of the package. */
export const EXCLUDED = ['fixture', 'node_modules'];

/** Copies the package files of `src` to a fresh `out`, without the entries of `EXCLUDED`. */
export function buildStarlight(src = 'projects/starlight', out = 'dist/starlight') {
  rmSync(out, { recursive: true, force: true });
  cpSync(src, out, {
    recursive: true,
    filter: (path) => !EXCLUDED.includes(relative(src, path).split(sep)[0]),
  });
  return join(out, 'package.json');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [src, out] = process.argv.slice(2);
  buildStarlight(src, out);
}
