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

describe('demo Tailwind entry', () => {
  const entry = 'apps/helix-demo/src/tailwind.css';
  const output = 'dist/demo/tailwind.css';
  const web = 'projects/app/styles/web.css';
  it('scans the sources of the demo, and those of web.css, so its order of utilities wins', () => {
    const css = read(entry);
    expect(css).toContain('@source "./**/*.{html,ts}";');
    expect(css).toContain('@source "../../../projects/app/web/**/*.{html,ts}";');
  });

  it('brings no second preflight', () => {
    const css = read(entry);
    expect(css).not.toContain('preflight.css');
    expect(css).not.toMatch(/@import ["']tailwindcss["']/);
  });

  it.each(['@custom-variant dark', '@theme {'])('has the same %s as web.css', (start) => {
    const part = (css: string) =>
      css.match(start === '@theme {' ? /@theme \{[^}]*\}/ : /@custom-variant dark \([^;]*;/)?.[0];
    expect(part(read(entry))).toBeDefined();
    expect(part(read(entry))).toBe(part(read(web)));
  });

  it('is loaded by the demo after web.css and lies outside its build output', () => {
    expect(demoStyles.indexOf(output)).toBeGreaterThan(demoStyles.indexOf('dist/app/web.css'));
    expect(output.startsWith('dist/helix-demo/')).toBe(false);
  });

  const demoScripts = Object.keys(scripts).filter((name) =>
    /ng (serve|build) helix-demo|screenshots\.mjs/.test(scripts[name]),
  );

  it('finds the scripts that build or serve the demo', () => {
    expect(demoScripts).toEqual(
      expect.arrayContaining(['start', 'build', 'build:demo', 'build:demo:pages', 'watch']),
    );
  });

  it.each(demoScripts)('pnpm %s builds it before the demo', (name) => {
    const command = expand(name);
    const built = command.indexOf(`-o ${output}`);
    expect(built).toBeGreaterThan(-1);
    expect(built).toBeLessThan(command.search(/ng (serve|build) helix-demo|screenshots\.mjs/));
  });

  it.each(['start', 'watch'])('pnpm %s also watches it', (name) => {
    expect(expand(name)).toContain(`-o ${output} --watch`);
  });
});
