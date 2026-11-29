import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tree } from '../../projects/tokens/src/components/tree.ts';

const read = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8');

describe('tree: the bar and weight of the selected row', () => {
  it('are off by default, the width with a unit so that calculating with it works', () => {
    expect(tree.node.selectedIndicatorWidth).toBe('0px');
    expect(tree.node.selectedFontWeight).toBe('inherit');
  });

  it('are drawn from their tokens', () => {
    const css = read('projects/ui/styles/tree.scss');
    for (const name of ['font-weight', 'indicator-width', 'indicator-color']) {
      expect(css).toContain(`var(--h-tree-node-selected-${name})`);
    }
  });

  it('are set by hx-settings-view through the tokens alone', () => {
    const css = read('projects/desktop/src/lib/settings/settings-view.css');
    expect(css).toContain('--h-tree-node-selected-indicator-width:');
    expect(css).not.toContain('::ng-deep');
  });
});
