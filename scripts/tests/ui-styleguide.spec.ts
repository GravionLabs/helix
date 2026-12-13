import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { componentGroups } from '../../apps/site/.vitepress/sidebar';
import { componentsIndex, packagedLink, rewriteLinks } from '../build-styleguide.mjs';

const ROOT = resolve(__dirname, '../..');
const SOURCE = join(ROOT, 'docs/styleguide');
const SITE = 'https://gravionlabs.github.io/helix';
const GUIDES = readdirSync(SOURCE).filter((f) => f.endsWith('.md'));

/** The targets of the Markdown links outside fenced code. */
const linksOf = (markdown: string) =>
  [...markdown.replace(/^```[\s\S]*?^```/gm, '').matchAll(/\]\(\s*([^()\s]+)/g)].map((m) => m[1]);

describe('helix-ui style guide in the package (#1236)', () => {
  // a consumer app with the built package in its node_modules
  const app = realpathSync(mkdtempSync(join(tmpdir(), 'helix-ui-styleguide-')));
  const out = join(app, 'node_modules/@gravionlabs/helix-ui');
  const guide = (file: string) => readFileSync(join(out, 'styleguide', file), 'utf8');

  beforeAll(() => {
    mkdirSync(join(out, 'styleguide'), { recursive: true });
    writeFileSync(join(out, 'styleguide/removed.md'), 'left over from an earlier build');
    writeFileSync(join(out, 'package.json'), '{"name":"@gravionlabs/helix-ui","exports":{".":{}}}');
    execFileSync('node', [join(ROOT, 'scripts/build-ui-css.mjs')], {
      cwd: ROOT,
      env: { ...process.env, HELIX_UI_CSS_OUT: out },
      stdio: 'pipe',
    });
  }, 120_000);

  afterAll(() => rmSync(app, { recursive: true, force: true }));

  it('copies the core file and every deep dive, adds the component index, and nothing else', () => {
    expect(GUIDES).toContain('STYLEGUIDE.md');
    expect(GUIDES.length).toBeGreaterThan(1);
    expect(readdirSync(join(out, 'styleguide')).sort((a, b) => a.localeCompare(b))).toEqual(
      [...GUIDES, 'components-index.md'].sort((a, b) => a.localeCompare(b)),
    );
  });

  it.each(GUIDES)('changes nothing but link targets in %s', (file) => {
    const withoutTargets = (s: string) => s.replace(/\]\([^()\s]+/g, '](');
    expect(withoutTargets(guide(file))).toBe(
      withoutTargets(readFileSync(join(SOURCE, file), 'utf8')),
    );
  });

  it.each(GUIDES)('keeps no relative link of %s that leaves the folder', (file) => {
    for (const link of linksOf(guide(file))) {
      if (link.startsWith('https://') || link.startsWith('#')) continue;
      const target = link.split('#')[0];
      expect(target, link).not.toContain('/');
      expect(existsSync(join(out, 'styleguide', target)), link).toBe(true);
    }
  });

  it('rewrites links that leave the folder to the docs site, with clean URLs', () => {
    const core = guide('STYLEGUIDE.md');
    expect(core).toContain(`](${SITE}/components/dialog)`);
    expect(core).toContain(`](${SITE}/THEMING#density)`);
    expect(core).toContain(`](${SITE}/components/)`);
    expect(core).toContain('](forms.md)');
  });

  it('sends links to pages the site does not publish to GitHub', () => {
    expect(guide('STYLEGUIDE.md')).toContain(
      '](https://github.com/GravionLabs/helix/blob/main/docs/adr/0008-',
    );
    expect(GUIDES.map(guide).join('')).not.toContain(`${SITE}/adr/`);
  });

  it('rewrites reference definitions, and leaves fenced code and external links alone', () => {
    const source = [
      '[theming]: ../THEMING.md#density',
      '```md',
      '[x](../LINT.md)',
      '```',
      '[y](../LINT.md "Lint") [z](https://example.com) [a](#top) [b](color.md#focus)',
    ].join('\n');
    expect(rewriteLinks(source).split('\n')).toEqual([
      `[theming]: ${SITE}/THEMING#density`,
      '```md',
      '[x](../LINT.md)',
      '```',
      `[y](${SITE}/LINT "Lint") [z](https://example.com) [a](#top) [b](color.md#focus)`,
    ]);
  });

  it('fails on a link that leads nowhere', () => {
    expect(() => packagedLink('../components/no-such.md')).toThrow(/leads nowhere/);
    expect(() => packagedLink('no-such.md')).toThrow(/leads nowhere/);
  });

  it('exports the guide, so a consumer resolves it by package path', () => {
    const pkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'));
    expect(pkg.exports['./styleguide/*']).toBe('./styleguide/*');
    const require = createRequire(join(app, 'main.js'));
    for (const file of GUIDES) {
      expect(require.resolve(`@gravionlabs/helix-ui/styleguide/${file}`)).toBe(
        join(out, 'styleguide', file),
      );
    }
  });
});

describe('component index in the package (#1611)', () => {
  const readme = readFileSync(join(ROOT, 'docs/components/README.md'), 'utf8');
  const index = componentsIndex(readme);
  /** Every table row that links a page, found independently of the generator. */
  const rows = [...readme.matchAll(/^\|\s*\[([^\]]+)\]\(([^)#\s]+)\.md[^|]*\|(.*)\|\s*$/gm)].map(
    ([, name, stem, description]) => ({ name, stem, description: description.trim() }),
  );
  /** The lines of the index under each `## heading`. */
  const sections = new Map(
    index
      .split(/^## /m)
      .slice(1)
      .map((section) => {
        const [heading, ...lines] = section.split('\n');
        return [heading, lines.filter(Boolean)] as const;
      }),
  );

  it('has one line for every README row, under the heading of its group', () => {
    const groups = componentGroups(readme);
    expect(groups.flatMap((g) => g.items)).toHaveLength(rows.length);
    expect([...sections.keys()]).toEqual(
      groups.map((g) => (g.text === 'Code' ? 'Code (`@gravionlabs/helix-code`)' : g.text)),
    );
    [...sections.values()].forEach((lines, i) => {
      expect(lines.map((line) => /^- [^(]+ \(([a-z0-9-]+)\): \S/.exec(line)?.[1])).toEqual(
        groups[i].items.map((item) => item.link.slice('/components/'.length)),
      );
    });
  });

  it('has a line for every component page', () => {
    const pages = readdirSync(join(ROOT, 'docs/components'))
      .filter((f) => f.endsWith('.md') && f !== 'README.md')
      .map((f) => f.slice(0, -'.md'.length));
    for (const page of pages) expect(index, page).toContain(` (${page}): `);
  });

  it('names the address of a page and carries no Markdown link', () => {
    expect(index).toContain(`\`${SITE}/components/<stem>\``);
    expect(linksOf(index)).toEqual([]);
    expect(componentsIndex('## A (1)\n| [B](b.md) | `hx-b` in an [`hx-c`](c.md). |')).toContain(
      '## A\n\n- B (b): `hx-b` in an `hx-c`.\n',
    );
  });

  it('stays within 8,000 characters, and every README description within 120', () => {
    expect(index.length).toBeLessThanOrEqual(8000);
    for (const row of rows) expect(row.description.length, row.stem).toBeLessThanOrEqual(120);
  });

  it('is named by the guide with a reading condition', () => {
    for (const file of ['STYLEGUIDE.md', 'components.md']) {
      const text = readFileSync(join(SOURCE, file), 'utf8').replace(/\s+/g, ' ');
      expect(text, file).toMatch(/[Bb]efore you add or choose a control or build a component/);
      expect(text, file).toContain('components-index.md, next to this file in the package');
    }
  });
});
