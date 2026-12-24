#!/usr/bin/env node
/**
 * ng-packagr bundles the typings of helix-shell into one file and drops the JSDoc of re-exports, so an app would not
 * see that a forwarded name is deprecated. This copies each comment of the `export { … } from` statements in the
 * public API to the name in the export list of the built typings.
 *
 * Run after `ng build shell`: `node scripts/annotate-shell-types.mjs`
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const parse = (name, text) => ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);

const exportLists = (source) =>
  source.statements.filter(
    (s) => ts.isExportDeclaration(s) && s.exportClause && ts.isNamedExports(s.exportClause),
  );

/** The typings with the comments of the re-exports of the public API; throws for a name the typings do not export. */
export function annotate(publicApi, typings) {
  const api = parse('public-api.ts', publicApi);
  const notes = new Map();
  for (const statement of exportLists(api)) {
    if (statement.isTypeOnly || !statement.moduleSpecifier) continue;
    for (const element of statement.exportClause.elements) {
      const note = publicApi.slice(element.getFullStart(), element.getStart(api)).match(/\/\*\*.*?\*\//s);
      if (note) notes.set(element.name.text, note[0]);
    }
  }
  const output = parse('index.d.ts', typings);
  const inserts = [];
  for (const statement of exportLists(output)) {
    for (const element of statement.exportClause.elements) {
      const note = notes.get(element.name.text);
      if (!note) continue;
      notes.delete(element.name.text);
      // a second run finds the comment already there
      if (typings.slice(element.getFullStart(), element.getStart(output)).includes(note)) continue;
      inserts.push([element.getStart(output), `\n${note}\n`]);
    }
  }
  if (notes.size > 0) throw new Error(`not exported by the typings: ${[...notes.keys()].join(', ')}`);
  return inserts
    .sort(([a], [b]) => b - a)
    .reduce((text, [at, note]) => text.slice(0, at) + note + text.slice(at), typings);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = join(import.meta.dirname, '..');
  const dist = join(root, 'dist/shell');
  const { types } = JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8'));
  const file = join(dist, types);
  const publicApi = readFileSync(join(root, 'projects/shell/src/public-api.ts'), 'utf8');
  writeFileSync(file, annotate(publicApi, readFileSync(file, 'utf8')));
}
