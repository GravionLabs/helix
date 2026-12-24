import { readFileSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');

const scripts: Record<string, string> = JSON.parse(read('package.json')).scripts;
const demoStyles: string[] = JSON.parse(read('angular.json')).projects['helix-demo'].architect.build
  .options.styles;

/** `dist/<pkg>/styles.css` that a package script writes with the tailwindcss CLI (`-o …`). */
const tailwindOutputs = (text: string): string[] =>
  [...text.matchAll(/-o (dist\/[\w-]+\/(?:styles|workbench|web|web-globals)\.css)/g)].map(
    (m) => m[1],
  );

/** `dist/<pkg>/styles.css` that the library builder copies as an asset of a library (helix-app). */
function packagedStylesheets(): string[] {
  const projects: Record<
    string,
    {
      architect?: {
        build?: {
          builder?: string;
          options?: { assets?: unknown[]; outputPath?: string };
        };
      };
    }
  > = JSON.parse(read('angular.json')).projects;
  const found: string[] = [];
  for (const [name, project] of Object.entries(projects)) {
    const build = project.architect?.build;
    if (build?.builder !== '@angular/build:library') continue;
    const globs = (build.options?.assets ?? []).flatMap((a) =>
      typeof a === 'object' ? [(a as { glob?: string }).glob ?? ''] : [],
    );
    for (const file of ['styles.css', 'workbench.css']) {
      const copied = globs.some((g) => g === file || g === '{styles,workbench}.css');
      if (copied) found.push(posix.join(build.options?.outputPath ?? `dist/${name}`, file));
    }
  }
  return found;
}

/** A script with every `pnpm <script>` it calls inlined, so the whole command line can be searched. */
const expand = (name: string, seen = new Set<string>()): string => {
  if (seen.has(name)) return '';
  seen.add(name);
  return scripts[name].replace(/pnpm ([\w:-]+)/g, (call, inner) =>
    scripts[inner] ? expand(inner, seen) : call,
  );
};

// The stylesheets of the obsolete helix-shell are copies; the demo uses the new entries only (ADR 0041).
const shipped = [
  ...new Set([...Object.values(scripts).flatMap(tailwindOutputs), ...packagedStylesheets()]),
].filter((file) => !file.startsWith('dist/shell/'));

describe('demo stylesheets', () => {
  it('finds the library stylesheets', () => {
    expect(shipped).toEqual(
      expect.arrayContaining([
        'dist/app/web.css',
        'dist/app/web-globals.css',
        'dist/ag-grid/styles.css',
        'dist/app/styles.css',
        'dist/app/workbench.css',
      ]),
    );
  });

  it('the demo loads nothing of helix-shell', () => {
    expect(demoStyles.filter((file) => file.includes('dist/shell/'))).toEqual([]);
  });

  it.each(shipped)('the demo loads %s', (stylesheet) => {
    expect(demoStyles).toContain(stylesheet);
  });

  it.each(shipped)('pnpm start builds and watches %s before ng serve', (stylesheet) => {
    const start = expand('start');
    const serve = start.indexOf('"ng serve helix-demo"');
    expect(serve).toBeGreaterThan(-1);
    const built = start.indexOf(`-o ${stylesheet}`);
    expect(built, 'built before the dev server').toBeGreaterThan(-1);
    expect(built).toBeLessThan(serve);
    expect(start).toContain(`-o ${stylesheet} --watch`);
  });
});
