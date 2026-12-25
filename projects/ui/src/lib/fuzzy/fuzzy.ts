/** A half-open range of characters in a text: `end` is exclusive. */
export interface HxTextRange {
  readonly start: number;
  readonly end: number;
}

/** The result of a fuzzy match: a score (higher is better), its kind and the matched characters as ranges. */
export interface HxFuzzyMatch {
  readonly score: number;
  /**
   * `words`: every run of matched characters starts a word. `scattered`: at least one starts inside a word; such a
   * match is mostly chance, and `hxFuzzyRank` lists it only when no item matches better.
   */
  readonly kind: 'words' | 'scattered';
  /** Ascending, with consecutive matched characters merged into one range. */
  readonly ranges: readonly HxTextRange[];
}

/** More than the characters and positions of a match add up to, so that the kind, then the order, rank first. */
const WORDS_TIER = 1_000_000;
const ORDER_TIER = 100_000;

/** Gaps longer than this cost no more. */
const MAX_GAP = 10;

const SEPARATOR = /[^\p{L}\p{M}\p{N}]/u;

function isWordStart(text: string, index: number): boolean {
  return index === 0 || SEPARATOR.test(text[index - 1]);
}

/** True when `query` occurs in order in `text`, on characters that are not `used`. */
function isSubsequence(query: string, text: string, used: ReadonlySet<number>): boolean {
  let i = 0;
  for (let at = 0; at < text.length && i < query.length; at++) {
    if (text[at] === query[i] && !used.has(at)) i++;
  }
  return i === query.length;
}

/** The text in lower case, unchanged when lower casing would shift the positions. */
function fold(value: string): string {
  const lower = value.toLowerCase();
  return lower.length === value.length ? lower : value;
}

interface Alignment {
  readonly score: number;
  readonly positions: readonly number[];
}

interface Cell {
  readonly score: number;
  /** Where the previous character of the query is. */
  readonly from: number;
}

/**
 * The best scoring way to find the characters of `query` in order in `text`, on characters that are not `used`;
 * with `wordsOnly` every run of characters starts a word. `null` when there is none.
 */
function align(
  query: string,
  text: string,
  used: ReadonlySet<number>,
  wordsOnly: boolean,
): Alignment | null {
  // `rows[i][at]`: the best alignment that has `query[i]` at `at`
  const rows: (Cell | undefined)[][] = [];
  for (let i = 0; i < query.length; i++) {
    const previous = rows.at(-1);
    const row = Array.from<Cell | undefined>({ length: text.length });
    // the best of the previous row that is more than MAX_GAP characters back
    let far: Cell | undefined;
    for (let at = 0; at < text.length; at++) {
      const leaving = previous?.[at - MAX_GAP - 2];
      if (leaving && (!far || leaving.score > far.score)) {
        far = { score: leaving.score, from: at - MAX_GAP - 2 };
      }
      if (text[at] !== query[i] || used.has(at)) continue;
      const wordStart = isWordStart(text, at);
      const mayStart = !wordsOnly || wordStart;
      let best: Cell | undefined;
      if (!previous) {
        if (mayStart) best = { score: 0, from: -1 };
      } else {
        const next = previous[at - 1];
        if (next) best = { score: next.score + 5, from: at - 1 };
        if (mayStart) {
          if (far && (!best || far.score - MAX_GAP / 2 > best.score)) {
            best = { score: far.score - MAX_GAP / 2, from: far.from };
          }
          for (let gap = 1; gap <= MAX_GAP; gap++) {
            const before = previous[at - gap - 1];
            if (before && (!best || before.score - gap / 2 > best.score)) {
              best = { score: before.score - gap / 2, from: at - gap - 1 };
            }
          }
        }
      }
      if (!best) continue;
      const worth = 1 + (at === 0 ? 10 : 0) + (wordStart ? 8 : 0);
      row[at] = { score: best.score + worth, from: best.from };
    }
    rows.push(row);
  }

  const last = rows[rows.length - 1];
  let end = -1;
  for (let at = 0; at < text.length; at++) {
    const cell = last[at];
    if (cell && (end < 0 || cell.score > last[end]!.score)) end = at;
  }
  if (end < 0) return null;
  const positions = Array.from<number>({ length: query.length });
  for (let i = query.length - 1, at = end; i >= 0; at = rows[i][at]!.from, i--) positions[i] = at;
  return { score: last[end]!.score, positions };
}

type Found = Alignment & { readonly kind: HxFuzzyMatch['kind'] };

/** The best alignment, one of runs that all start a word before any other. */
function find(query: string, text: string, used: ReadonlySet<number>): Found | null {
  if (!isSubsequence(query, text, used)) return null;
  const words = align(query, text, used, true);
  if (words) return { ...words, kind: 'words' };
  return { ...align(query, text, used, false)!, kind: 'scattered' };
}

/** Every word of the query on characters of its own, in any order; the longest word takes its place first. */
function findInAnyOrder(words: readonly string[], text: string): Found | null {
  const used = new Set<number>();
  let score = 0;
  let kind: Found['kind'] = 'words';
  for (const word of [...words].sort((a, b) => b.length - a.length)) {
    const found = find(word, text, used);
    if (!found) return null;
    score += found.score;
    if (found.kind === 'scattered') kind = 'scattered';
    for (const position of found.positions) used.add(position);
  }
  return { score, kind, positions: [...used].sort((a, b) => a - b) };
}

/**
 * Matches `query` against `text`, ignoring case. The characters of the query must occur in the text in order, with the
 * whitespace of the query ignored, or each word of the query must occur on its own, the words in any order. Returns
 * `null` when it does not match. An empty query matches everything with score 0 and no ranges.
 *
 * A match whose runs of characters all start a word (the first character of the text, or one after anything but a
 * letter or digit) has the kind `words` and scores above every `scattered` one. Within a kind, a match in the order of
 * the query scores above one in another order. Then a consecutive run, a word start and index 0 score higher, gaps and
 * long texts lower, and an exact and a prefix match get a bonus.
 */
export function hxFuzzyMatch(query: string, text: string): HxFuzzyMatch | null {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return { score: 0, kind: 'words', ranges: [] };
  const t = fold(text);
  const joined = words.join('');

  let found = find(joined, t, new Set());
  let inOrder = found !== null;
  if (words.length > 1 && found?.kind !== 'words') {
    const other = findInAnyOrder(words, t);
    if (other && (!found || other.kind === 'words')) {
      found = other;
      inOrder = false;
    }
  }
  if (!found) return null;

  let score = found.score - t.length * 0.01;
  if (found.kind === 'words') score += WORDS_TIER;
  if (inOrder) {
    score += ORDER_TIER;
    const phrase = words.join(' ');
    if (t === joined || t === phrase) score += 50;
    else if (t.startsWith(joined) || t.startsWith(phrase)) score += 20;
  }

  const ranges: HxTextRange[] = [];
  for (const position of found.positions) {
    const last = ranges[ranges.length - 1];
    if (last?.end === position)
      ranges[ranges.length - 1] = { start: last.start, end: position + 1 };
    else ranges.push({ start: position, end: position + 1 });
  }
  return { score, kind: found.kind, ranges };
}

/**
 * The items whose text matches `query`, best first. A `scattered` match (see `hxFuzzyMatch`) is listed only when no
 * item has a match of the kind `words`. Equal scores keep the input order; an empty query returns all items in the
 * input order.
 */
export function hxFuzzyRank<T>(
  items: readonly T[],
  query: string,
  text: (item: T) => string,
): { item: T; score: number; ranges: readonly HxTextRange[] }[] {
  const matches = items.flatMap((item, index) => {
    const match = hxFuzzyMatch(query, text(item));
    return match ? [{ item, match, index }] : [];
  });
  const words = matches.filter((m) => m.match.kind === 'words');
  return (words.length > 0 ? words : matches)
    .sort((a, b) => b.match.score - a.match.score || a.index - b.index)
    .map(({ item, match }) => ({ item, score: match.score, ranges: match.ranges }));
}
