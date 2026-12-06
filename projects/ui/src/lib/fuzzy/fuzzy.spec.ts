import { hxFuzzyMatch, hxFuzzyRank } from './fuzzy';

describe('hxFuzzyMatch', () => {
  it('returns the merged ranges of the matched characters', () => {
    expect(hxFuzzyMatch('opf', 'Open File')?.ranges).toEqual([
      { start: 0, end: 2 },
      { start: 5, end: 6 },
    ]);
  });

  it('returns null when a character is missing or out of order', () => {
    expect(hxFuzzyMatch('xyz', 'Open File')).toBeNull();
    expect(hxFuzzyMatch('fo', 'of')).toBeNull();
  });

  it('matches an empty or whitespace-only query with score 0 and no ranges', () => {
    expect(hxFuzzyMatch('', 'anything')).toEqual({ score: 0, ranges: [] });
    expect(hxFuzzyMatch('  \t', 'anything')).toEqual({ score: 0, ranges: [] });
  });

  it('ignores whitespace in the query and case', () => {
    expect(hxFuzzyMatch('O P', 'open')?.ranges).toEqual([{ start: 0, end: 2 }]);
  });

  it('prefers a word start over an earlier occurrence', () => {
    expect(hxFuzzyMatch('f', 'afar file')?.ranges).toEqual([{ start: 5, end: 6 }]);
  });

  it('scores an exact match above a prefix match above a scattered one', () => {
    const exact = hxFuzzyMatch('git', 'git')!.score;
    const prefix = hxFuzzyMatch('git', 'git pull')!.score;
    const scattered = hxFuzzyMatch('git', 'toggle sidebar width')!.score;
    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(scattered);
  });
});

describe('hxFuzzyRank', () => {
  const id = (s: string) => s;

  it('ranks a prefix above a scattered match', () => {
    const result = hxFuzzyRank(['toggle sidebar width', 'git pull'], 'git', id);
    expect(result.map((r) => r.item)).toEqual(['git pull', 'toggle sidebar width']);
  });

  it('ranks word starts above an inner match', () => {
    const result = hxFuzzyRank(['Reopen Profile', 'Open File'], 'of', id);
    expect(result.map((r) => r.item)).toEqual(['Open File', 'Reopen Profile']);
  });

  it('drops items that do not match', () => {
    expect(hxFuzzyRank(['a', 'b'], 'a', id).map((r) => r.item)).toEqual(['a']);
  });

  it('keeps the input order for an empty query', () => {
    const result = hxFuzzyRank(['b', 'a', 'c'], ' ', id);
    expect(result.map((r) => r.item)).toEqual(['b', 'a', 'c']);
    expect(result.every((r) => r.score === 0 && r.ranges.length === 0)).toBe(true);
  });

  it('keeps the input order for equal scores', () => {
    const items = [
      { n: 1, t: 'abc' },
      { n: 2, t: 'abc' },
      { n: 3, t: 'abc' },
    ];
    expect(hxFuzzyRank(items, 'abc', (i) => i.t).map((r) => r.item.n)).toEqual([1, 2, 3]);
  });
});
