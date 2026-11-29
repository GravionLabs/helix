import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The marker of the active nav rail item matches the activity bar of helix-desktop (#1288).
const scss = readFileSync(
  resolve(
    __dirname,
    '../../projects/shell/src/lib/layout/components/nav-rail-item/nav-rail-item.scss',
  ),
  'utf8',
);
const accent = /\.helix-nav-rail-accent\s*\{([^}]*)\}/.exec(scss)?.[1] ?? '';

describe('nav rail stylesheet: marker of the active item', () => {
  it('is as high as the tinted area', () => {
    expect(accent).toContain('inset-block: 0');
    expect(accent).not.toContain('height:');
  });

  it('is a pill, rounded on all corners', () => {
    expect(accent).toContain('width: 3px');
    expect(accent).toContain('border-radius: 2px');
  });

  it('leaves a 2px gap to the area, on the start side', () => {
    expect(accent).toContain('inset-inline-start: -5px');
  });
});
