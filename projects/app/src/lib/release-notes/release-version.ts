import type { HxReleaseNote } from './release-notes-backend';

interface Version {
  readonly numbers: readonly number[];
  /** The identifiers after `-`; empty for a release. */
  readonly pre: readonly string[];
}

function parse(version: string): Version | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9a-z.-]+))?(?:\+[0-9a-z.-]+)?$/i.exec(version);
  return match ? { numbers: match.slice(1, 4).map(Number), pre: match[4]?.split('.') ?? [] } : null;
}

/** The order of two pre-release identifiers: numbers by value and before texts. */
function compareIdentifiers(a: string, b: string): number {
  const [aIsNumber, bIsNumber] = [/^\d+$/.test(a), /^\d+$/.test(b)];
  if (aIsNumber && bIsNumber) return Number(a) - Number(b);
  if (aIsNumber !== bIsNumber) return aIsNumber ? -1 : 1;
  return a === b ? 0 : a < b ? -1 : 1;
}

/** The order of semantic versioning: `1.2.0-rc.2` is before `1.2.0-rc.10`, and both are before `1.2.0`. */
function compare(a: Version, b: Version): number {
  for (let i = 0; i < 3; i++) {
    if (a.numbers[i] !== b.numbers[i]) return a.numbers[i] - b.numbers[i];
  }
  if (!a.pre.length || !b.pre.length) return b.pre.length - a.pre.length;
  for (let i = 0; i < Math.min(a.pre.length, b.pre.length); i++) {
    const order = compareIdentifiers(a.pre[i], b.pre[i]);
    if (order !== 0) return order;
  }
  return a.pre.length - b.pre.length;
}

/** What a start of the app does with the running version. */
export interface ReleaseStart {
  /** The running version is to be stored as the last seen one. */
  readonly store: boolean;
  /** The app was updated since the last start. */
  readonly announce: boolean;
}

/**
 * Compares the running version with the one seen before (`null`: none, the first start). A downgrade is stored and
 * not announced; a running version that is none (`''` without app info) changes nothing.
 */
export function decideReleaseStart(running: string, seen: string | null): ReleaseStart {
  const now = parse(running);
  if (!now) return { store: false, announce: false };
  const before = seen === null ? null : parse(seen);
  if (!before) return { store: true, announce: false };
  const order = compare(now, before);
  return { store: order !== 0, announce: order > 0 };
}

/**
 * The notes newer than `since`, newest first. A version that cannot be compared is kept, after the others.
 */
export function selectReleaseNotes(
  notes: readonly HxReleaseNote[],
  since: string | null,
): HxReleaseNote[] {
  const seen = since === null ? null : parse(since);
  return notes
    .map((note) => ({ note, version: parse(note.version) }))
    .filter(({ version }) => !seen || !version || compare(version, seen) > 0)
    .sort((a, b) => {
      if (a.version && b.version) return compare(b.version, a.version);
      return Number(!a.version) - Number(!b.version);
    })
    .map(({ note }) => note);
}
