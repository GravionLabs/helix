import {
  hxEditorGroupIds,
  hxRemoveEditorGroup,
  hxResizeEditorSizes,
  hxSetEditorSplitSizes,
  hxSplitEditorGroup,
  isHxEditorLayout,
  type HxEditorLayoutNode,
} from './editor-layout';

const g = (id: number): HxEditorLayoutNode => ({ kind: 'group', id });
const split = hxSplitEditorGroup;

describe('hxSplitEditorGroup', () => {
  it('turns a lone group into a split of two halves', () => {
    expect(split(g(1), 1, 2, 'row', 10)).toEqual({
      kind: 'split',
      id: 10,
      dir: 'row',
      children: [g(1), g(2)],
      sizes: [0.5, 0.5],
    });
  });

  it('gives the source the ratio and the new group the rest', () => {
    expect(split(g(1), 1, 2, 'row', 10, 0.6)).toMatchObject({ sizes: [0.6, 0.4] });
    const row = split(g(1), 1, 2, 'row', 10);
    const sizes = (split(row, 2, 3, 'row', 11, 0.8) as unknown as { sizes: number[] }).sizes;
    expect(sizes[0]).toBe(0.5);
    expect(sizes[1]).toBeCloseTo(0.4);
    expect(sizes[2]).toBeCloseTo(0.1);
  });

  it.each([0, 1, -0.2, 1.5, NaN])('treats the ratio %s as 0.5', (ratio) => {
    expect(split(g(1), 1, 2, 'row', 10, ratio)).toMatchObject({ sizes: [0.5, 0.5] });
  });

  it('adds a sibling in a split of the same direction and halves the source', () => {
    const row = split(g(1), 1, 2, 'row', 10);
    expect(split(row, 2, 3, 'row', 11)).toEqual({
      kind: 'split',
      id: 10,
      dir: 'row',
      children: [g(1), g(2), g(3)],
      sizes: [0.5, 0.25, 0.25],
    });
  });

  it('nests a split of the other direction', () => {
    const row = split(g(1), 1, 2, 'row', 10);
    const nested = split(row, 2, 3, 'column', 11);
    expect(hxEditorGroupIds(nested)).toEqual([1, 2, 3]);
    expect(nested).toMatchObject({
      dir: 'row',
      children: [g(1), { kind: 'split', id: 11, dir: 'column', children: [g(2), g(3)] }],
    });
  });

  it('ignores an unknown group and does not mutate', () => {
    const row = split(g(1), 1, 2, 'row', 10);
    const before = JSON.stringify(row);
    expect(split(g(1), 9, 2, 'row', 10)).toEqual(g(1));
    split(row, 1, 3, 'row', 11);
    expect(JSON.stringify(row)).toBe(before);
  });
});

describe('hxRemoveEditorGroup', () => {
  it('collapses a split left with one child', () => {
    expect(hxRemoveEditorGroup(split(g(1), 1, 2, 'row', 10), 2)).toEqual(g(1));
  });

  it('gives the share to the remaining siblings in proportion', () => {
    const layout = split(split(g(1), 1, 2, 'row', 10), 2, 3, 'row', 11); // 0.5 0.25 0.25
    expect(hxRemoveEditorGroup(layout, 1)).toMatchObject({
      sizes: [0.5, 0.5],
      children: [g(2), g(3)],
    });
    const three = hxSetEditorSplitSizes(layout, 10, [0.2, 0.2, 0.6]);
    const sizes = (hxRemoveEditorGroup(three, 3) as unknown as { sizes: number[] }).sizes;
    expect(sizes).toEqual([0.5, 0.5]);
    const uneven = hxSetEditorSplitSizes(layout, 10, [0.5, 0.3, 0.2]);
    const rest = (hxRemoveEditorGroup(uneven, 1) as unknown as { sizes: number[] }).sizes;
    expect(rest[0]).toBeCloseTo(0.6);
    expect(rest[1]).toBeCloseTo(0.4);
  });

  it('returns null for the last group', () => {
    expect(hxRemoveEditorGroup(g(1), 1)).toBeNull();
  });
});

describe('hxEditorGroupIds', () => {
  it('lists the groups in reading order', () => {
    const row = split(g(1), 1, 2, 'row', 10);
    const tree = split(split(row, 1, 3, 'column', 11), 2, 4, 'column', 12);
    expect(hxEditorGroupIds(tree)).toEqual([1, 3, 2, 4]);
  });
});

describe('hxSetEditorSplitSizes', () => {
  const row = split(g(1), 1, 2, 'row', 10);

  it('sets normalised sizes on the split', () => {
    expect(hxSetEditorSplitSizes(row, 10, [3, 1])).toMatchObject({ sizes: [0.75, 0.25] });
  });

  it('ignores a list of the wrong length or an unknown split', () => {
    expect(hxSetEditorSplitSizes(row, 10, [1])).toBe(row);
    expect(hxSetEditorSplitSizes(row, 99, [3, 1])).toEqual(row);
  });
});

describe('hxResizeEditorSizes', () => {
  it('moves the divider between two neighbors', () => {
    const next = hxResizeEditorSizes([0.5, 0.5], 0, 0.2);
    expect(next[0]).toBeCloseTo(0.7);
    expect(next[1]).toBeCloseTo(0.3);
  });

  it('keeps each neighbor above the minimum', () => {
    const high = hxResizeEditorSizes([0.5, 0.5], 0, 0.9);
    expect(high[0]).toBeCloseTo(0.9);
    expect(high[1]).toBeCloseTo(0.1);
    expect(hxResizeEditorSizes([0.5, 0.5], 0, -0.9)[0]).toBeCloseTo(0.1);
    expect(hxResizeEditorSizes([0.5, 0.5], 0, 0.9, 0.2)[1]).toBeCloseTo(0.2);
  });

  it('keeps half of a pair smaller than twice the minimum', () => {
    const next = hxResizeEditorSizes([0.1, 0.1, 0.8], 0, 0.05);
    expect(next[0]).toBeCloseTo(0.1);
    expect(next[1]).toBeCloseTo(0.1);
  });

  it('leaves other panes alone and ignores a bad divider index', () => {
    expect(hxResizeEditorSizes([0.2, 0.4, 0.4], 1, 0.1)[0]).toBe(0.2);
    expect(hxResizeEditorSizes([0.5, 0.5], 1, 0.1)).toEqual([0.5, 0.5]);
  });
});

describe('isHxEditorLayout', () => {
  const ok = { kind: 'split', id: 10, dir: 'row', children: [g(1), g(2)], sizes: [0.5, 0.5] };

  it('accepts a valid tree and collects the group ids', () => {
    const seen: number[] = [];
    expect(isHxEditorLayout(ok, seen)).toBe(true);
    expect(seen).toEqual([1, 2]);
    expect(isHxEditorLayout(g(3), [])).toBe(true);
  });

  it('accepts a size of zero (a collapsed pane)', () => {
    expect(isHxEditorLayout({ ...ok, sizes: [1, 0] }, [])).toBe(true);
  });

  it.each([
    ['null', null],
    ['no id', { kind: 'group' }],
    ['a fraction as id', { kind: 'group', id: 1.5 }],
    ['one child', { ...ok, children: [g(1)], sizes: [1] }],
    ['sizes of another length', { ...ok, sizes: [1] }],
    ['a negative size', { ...ok, sizes: [1.5, -0.5] }],
    ['an infinite size', { ...ok, sizes: [Infinity, 1] }],
    ['a string size', { ...ok, sizes: ['0.5', 0.5] }],
    ['an unknown dir', { ...ok, dir: 'diagonal' }],
    ['an unknown kind', { kind: 'tab', id: 1 }],
    ['a bad nested child', { ...ok, children: [g(1), { kind: 'group' }] }],
  ])('rejects %s', (_name, raw) => {
    expect(isHxEditorLayout(raw, [])).toBe(false);
  });
});
