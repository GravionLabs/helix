// What the contrast scan of the demo may still find (`contrast.e2e.ts`). A finding has a key: `control <element>`
// (the border or background of a control below 3:1), `not-measured <element>` (it could not be measured) or
// `text <color> on <color>` (axe-core `color-contrast`). The baseline lists for each key why it stays, and how often
// it is found on each screen as `[light, dark]`. It only shrinks: more findings fail, and so do fewer (stale).

export type Theme = 'light' | 'dark';

export interface Entry {
  reason: string;
  /** Screen (a route of `DEMO_ROUTES` or a state) to the number of findings in the light and the dark theme. */
  found: Record<string, readonly [light: number, dark: number]>;
}

export type Baseline = Record<string, Entry>;

/** The key of a finding of the scan: the last step of its selector, without positions and generated numbers. */
export function elementKey(selector: string): string {
  const last = selector
    .split(' > ')
    .at(-1)!
    .replace(/:nth-of-type\(\d+\)/g, '');
  return last.startsWith('#') ? last.replace(/\d+/g, 'N') : last;
}

/** What differs between the findings of one screen in one theme and the baseline, one line each. */
export function compare(
  screen: string,
  theme: Theme,
  found: Map<string, string[]>,
  baseline: Baseline,
): string[] {
  const index = theme === 'light' ? 0 : 1;
  const problems: string[] = [];
  for (const [key, details] of found) {
    const allowed = baseline[key]?.found[screen]?.[index] ?? 0;
    if (details.length > allowed) {
      const lines = details.map((detail) => `    ${detail}`).join('\n');
      problems.push(
        `new: "${key}" on ${screen} (${theme}): ${details.length}, baseline ${allowed}\n${lines}`,
      );
    }
  }
  for (const [key, entry] of Object.entries(baseline)) {
    const allowed = entry.found[screen]?.[index] ?? 0;
    const count = found.get(key)?.length ?? 0;
    if (count < allowed) {
      problems.push(
        `stale: "${key}" on ${screen} (${theme}): ${count}, baseline ${allowed}. Lower it in contrast-baseline.json.`,
      );
    }
  }
  return problems;
}
