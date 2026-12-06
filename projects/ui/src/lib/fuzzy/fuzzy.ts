/** A half-open range of characters in a text: `end` is exclusive. */
export interface HxTextRange {
  readonly start: number;
  readonly end: number;
}

/** The result of a fuzzy match: a score (higher is better) and the matched characters as ranges. */
export interface HxFuzzyMatch {
  readonly score: number;
  /** Ascending, with consecutive matched characters merged into one range. */
  readonly ranges: readonly HxTextRange[];
}

const WORD_SEPARATORS = ' -_./\\';

function isWordStart(text: string, index: number): boolean {
  return index === 0 || WORD_SEPARATORS.includes(text[index - 1]);
}

/** True when `query[from..]` occurs in order in `text[start..]`. */
function isSubsequence(query: string, from: number, text: string, start: number): boolean {
  let at = start;
  for (let i = from; i < query.length; i++) {
    at = text.indexOf(query[i], at);
    if (at < 0) return false;
    at++;
  }
  return true;
}

/** The text in lower case, unchanged when lower casing would shift the positions. */
function fold(value: string): string {
  const lower = value.toLowerCase();
  return lower.length === value.length ? lower : value;
}

/**
 * Matches `query` against `text`: every character of the query must occur in the text in
 * order, ignoring case; whitespace in the query is ignored. Returns `null` when it does not
 * match. An empty query matches everything with score 0 and no ranges.
 *
 * A consecutive run, a match at a word start (after space, `-`, `_`, `.`, `/`, `\`) and at
 * index 0 score higher; gaps and long texts lower; an exact and a prefix match get a bonus.
 * A word start is preferred over an earlier occurrence when the rest of the query still fits
 * behind it.
 */
export function hxFuzzyMatch(query: string, text: string): HxFuzzyMatch | null {
  const q = fold(query.replace(/\s+/g, ''));
  if (q.length === 0) return { score: 0, ranges: [] };
  const t = fold(text);

  const positions: number[] = [];
  let score = 0;
  let previous = -1;
  for (let i = 0; i < q.length; i++) {
    let at = t.indexOf(q[i], previous + 1);
    if (at < 0) return null;
    if (at !== previous + 1 || previous < 0) {
      if (!isWordStart(t, at)) {
        for (let next = t.indexOf(q[i], at + 1); next >= 0; next = t.indexOf(q[i], next + 1)) {
          if (isWordStart(t, next) && isSubsequence(q, i + 1, t, next + 1)) {
            at = next;
            break;
          }
        }
      }
    }
    if (!isSubsequence(q, i + 1, t, at + 1)) return null;
    score += 1;
    if (at === 0) score += 10;
    if (isWordStart(t, at)) score += 8;
    if (previous >= 0) {
      const gap = at - previous - 1;
      score += gap === 0 ? 5 : -Math.min(gap, 10) * 0.5;
    }
    positions.push(at);
    previous = at;
  }

  if (t.length === q.length && t === q) score += 50;
  else if (t.startsWith(q)) score += 20;
  score -= t.length * 0.01;

  const ranges: HxTextRange[] = [];
  for (const position of positions) {
    const last = ranges[ranges.length - 1];
    if (last?.end === position)
      ranges[ranges.length - 1] = { start: last.start, end: position + 1 };
    else ranges.push({ start: position, end: position + 1 });
  }
  return { score, ranges };
}

/**
 * The items whose text matches `query`, best first. Equal scores keep the input order; an
 * empty query returns all items in the input order.
 */
export function hxFuzzyRank<T>(
  items: readonly T[],
  query: string,
  text: (item: T) => string,
): { item: T; score: number; ranges: readonly HxTextRange[] }[] {
  const ranked: { item: T; score: number; ranges: readonly HxTextRange[]; index: number }[] = [];
  items.forEach((item, index) => {
    const match = hxFuzzyMatch(query, text(item));
    if (match) ranked.push({ item, score: match.score, ranges: match.ranges, index });
  });
  ranked.sort((a, b) => b.score - a.score || a.index - b.index);
  return ranked.map(({ item, score, ranges }) => ({ item, score, ranges }));
}
