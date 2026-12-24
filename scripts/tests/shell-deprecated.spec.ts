import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { annotate } from '../annotate-shell-types.mjs';

// Every export of the obsolete helix-shell says what replaces it, also in its bundled typings.
const ROOT = resolve(__dirname, '../..');
const PUBLIC_API = join(ROOT, 'projects/shell/src/public-api.ts');

describe('the deprecation of helix-shell', () => {
  it('marks every export @deprecated and names a successor', () => {
    const config = ts.getParsedCommandLineOfConfigFile(
      join(ROOT, 'tsconfig.json'),
      {},
      { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
    );
    const program = ts.createProgram([PUBLIC_API], {
      ...config?.options,
      paths: {
        '@gravionlabs/helix-ui': [join(ROOT, 'projects/ui/src/public-api.ts')],
        '@gravionlabs/helix-app': [join(ROOT, 'projects/app/src/public-api.ts')],
        '@gravionlabs/helix-app/web': [join(ROOT, 'projects/app/web/public_api.ts')],
      },
      baseUrl: ROOT,
      noEmit: true,
    });
    const checker = program.getTypeChecker();
    const source = program.getSourceFile(PUBLIC_API) as ts.SourceFile;
    const exports = checker.getExportsOfModule(checker.getSymbolAtLocation(source) as ts.Symbol);

    // the note is on the export itself, or on the declaration in this package that it re-exports
    const note = (symbol: ts.Symbol): string => {
      const own = symbol.getJsDocTags(checker).find((tag) => tag.name === 'deprecated');
      if (own) return ts.displayPartsToString(own.text);
      const declared = symbol.declarations?.[0];
      if (!declared || !ts.isExportSpecifier(declared)) return '';
      const target = checker.getAliasedSymbol(symbol);
      if (!target.declarations?.[0]?.getSourceFile().fileName.includes('projects/shell/'))
        return '';
      const tag = target.getJsDocTags(checker).find((t) => t.name === 'deprecated');
      return ts.displayPartsToString(tag?.text);
    };

    expect(exports.length).toBeGreaterThan(60);
    expect(exports.filter((symbol) => !/`\w+/.test(note(symbol))).map((s) => s.name)).toEqual([]);
  }, 120_000);

  const api = `export {
  /** @deprecated Use \`HxA\`. */
  HxA as HelixA,
} from 'successor';
`;
  const typings = `import { HxA as HelixA } from "successor";
export declare class Own {}
export { HelixA, Own };
`;

  it('puts the note of a re-export back into the typings, once', () => {
    const annotated = annotate(api, typings);
    expect(annotated).toContain('export { \n/** @deprecated Use `HxA`. */\nHelixA, Own };');
    expect(annotate(api, annotated)).toBe(annotated);
  });

  it('fails when the typings lack a name of the public API', () => {
    expect(() => annotate(api, 'export declare class Own {}\n')).toThrow(/HelixA/);
  });

  it('runs in the build of the libraries, right after the shell', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['build:lib']).toContain(
      'ng build shell && node scripts/annotate-shell-types.mjs',
    );
  });
});
