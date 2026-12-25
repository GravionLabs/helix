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
    expect(hxFuzzyMatch('', 'anything')).toEqual({ score: 0, kind: 'words', ranges: [] });
    expect(hxFuzzyMatch('  \t', 'anything')).toEqual({ score: 0, kind: 'words', ranges: [] });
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

  const ranked = (items: string[], query: string) =>
    hxFuzzyRank(items, query, id).map((r) => r.item);
  const marked = (query: string, text: string) =>
    hxFuzzyMatch(query, text)?.ranges.map((r) => text.slice(r.start, r.end));

  it.each(['of', 'OF'])('ranks the initials for "%s" above the word "of"', (query) => {
    const items = ['Toggle filters of the base', 'Open file', 'Open folder'];
    expect(ranked(items, query)).toEqual([
      'Open file',
      'Open folder',
      'Toggle filters of the base',
    ]);
  });

  it('ranks the initials of "nv" first', () => {
    expect(ranked(['Invert selection', 'Open recent vault now', 'New vault…'], 'nv')[0]).toBe(
      'New vault…',
    );
  });

  it('finds the words of a query in any order', () => {
    expect(ranked(['Close window', 'Close tab'], 'tab close')).toEqual(['Close tab']);
  });

  it('ranks the words in the order of the title higher', () => {
    expect(ranked(['Close tab', 'Tab close others'], 'tab close')).toEqual([
      'Tab close others',
      'Close tab',
    ]);
  });

  it('lists a scattered match only when no item matches better', () => {
    expect(ranked(['Toggle formatting toolbox', 'Git changes'], 'git')).toEqual(['Git changes']);
    expect(ranked(['Toggle formatting toolbox', 'Close tab'], 'git')).toEqual([
      'Toggle formatting toolbox',
    ]);
  });

  it('drops a match inside a word when another starts words', () => {
    expect(ranked(['Reopen Profile', 'Open File'], 'of')).toEqual(['Open File']);
  });

  it('tells the kind of a match', () => {
    expect(hxFuzzyMatch('opfi', 'Open File')?.kind).toBe('words');
    expect(hxFuzzyMatch('pen', 'Open File')?.kind).toBe('scattered');
    expect(hxFuzzyMatch('ile open', 'Open File')?.kind).toBe('scattered');
  });

  it('counts any character but a letter or digit as the end of a word', () => {
    expect(hxFuzzyMatch('p', 'View (preview)')?.kind).toBe('words');
    expect(hxFuzzyMatch('ffnen', 'Öffnen')?.kind).toBe('scattered');
  });

  it('returns the ranges of each kind of match', () => {
    expect(marked('clo', 'Close tab')).toEqual(['Clo']);
    expect(marked('ct', 'Close tab')).toEqual(['C', 't']);
    expect(marked('oe', 'Close tab')).toEqual(['o', 'e']);
    expect(marked('tab close', 'Close tab')).toEqual(['Close', 'tab']);
    expect(marked('ab lose', 'Close tab')).toEqual(['lose', 'ab']);
    expect(marked('tab cl', 'Close the tab')).toEqual(['Cl', 'tab']);
  });

  it('does not use a character for two words of the query', () => {
    expect(hxFuzzyMatch('tab tab', 'Close tab')).toBeNull();
    expect(marked('t tab', 'tab list')).toEqual(['tab', 't']);
  });

  it('finds a word start far behind the previous character', () => {
    expect(marked('ab', 'a very very long title b')).toEqual(['a', 'b']);
  });

  it('ranks a prefix above a later word', () => {
    expect(ranked(['show git log', 'git pull'], 'git')).toEqual(['git pull', 'show git log']);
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
