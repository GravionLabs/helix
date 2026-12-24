import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEMO_ROUTES } from '../../apps/site/src/lib/demo-links';

const ROOT = resolve(__dirname, '../..');
const PAGES = join(ROOT, 'apps/helix-demo/src/app/pages');
const SECTIONS = ['uikit', 'ag-grid', 'charts', 'code'];

/** The `docs` slugs each demo page passes to `app-source-tabs`. */
function pageDocs(): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const section of SECTIONS) {
    for (const dir of readdirSync(join(PAGES, section), { withFileTypes: true })) {
      if (!dir.isDirectory() || dir.name === 'sections') continue;
      const folder = join(PAGES, section, dir.name);
      // Not every page file ends in `-demo.html` (`code/conflict-markers`).
      const source = readdirSync(folder)
        .filter((f) => f.endsWith('.html'))
        .map((f) => readFileSync(join(folder, f), 'utf8'))
        .find((s) => s.includes('<app-source-tabs'));
      if (!source) continue;
      const match = /<app-source-tabs[^>]*\[docs\]="\[([^\]]*)\]"/.exec(source);
      result[`${section}/${dir.name}`] = match
        ? [...match[1].matchAll(/'([\w-]+)'/g)].map((m) => m[1])
        : [];
    }
  }
  return result;
}

describe('demo pages: Docs tab', () => {
  const docs = pageDocs();

  it('every demo page wraps app-source-tabs', () => {
    expect(Object.keys(docs).length).toBeGreaterThan(15);
  });

  it('links the same component pages as the site maps to the demo route', () => {
    for (const [route, slugs] of Object.entries(DEMO_ROUTES)) {
      expect(docs[route], route).toEqual([...slugs]);
    }
    for (const [page] of Object.entries(docs).filter(([, slugs]) => slugs.length)) {
      expect(DEMO_ROUTES[page], page).toBeDefined();
    }
  });

  it('every linked slug is a page of docs/components', () => {
    for (const slugs of Object.values(docs))
      for (const slug of slugs)
        expect(existsSync(join(ROOT, 'docs/components', `${slug}.md`)), slug).toBe(true);
  });
});
