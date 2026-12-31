import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { measureControlContrast } from '../../projects/lint/contrast.mjs';

// What the colors give is tested in a browser (apps/helix-demo/e2e/contrast-function.e2e.ts). Here: the function
// can be handed to a page.
const source = readFileSync('projects/lint/contrast.mjs', 'utf8');
const pkg = JSON.parse(readFileSync('projects/lint/package.json', 'utf8'));

describe('@gravionlabs/helix-lint/contrast', () => {
  it('is exported and packed, with its types', () => {
    expect(pkg.exports['./contrast']).toEqual({
      types: './contrast.d.mts',
      default: './contrast.mjs',
    });
    expect(pkg.files).toEqual(expect.arrayContaining(['contrast.mjs', 'contrast.d.mts']));
  });

  it('has no imports', () => {
    const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    expect(code).not.toMatch(/^\s*import\s|\bimport\(|\brequire\(/m);
  });

  it('runs from its text alone, without access to its module', () => {
    const context = { fillRect: () => undefined, getImageData: () => ({ data: [0, 0, 0, 255] }) };
    const element = { getContext: () => context };
    const page = {
      document: {
        createElement: () => element,
        adoptedStyleSheets: [],
        querySelectorAll: () => [],
      },
      CSSStyleSheet: class {
        replaceSync = () => undefined;
      },
    };
    // a new context has nothing of this module and of the test
    expect(runInNewContext(`(${measureControlContrast.toString()})()`, page)).toEqual({
      failed: [],
      notMeasured: [],
    });
  });
});
