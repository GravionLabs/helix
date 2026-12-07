import { isApplePlatform } from './platform';

/** One keyboard shortcut, resolved for the platform of the user. */
export interface HxShortcut {
  /** The labels for `hx-kbd` and `hxTooltipShortcut`: the modifiers, then the key. */
  readonly keys: readonly string[];
  /** The value for `aria-keyshortcuts`, for example `Meta+K` or `Control+K`. */
  readonly aria: string;
  /** True for a key event with this key and exactly these modifiers; never during an IME composition. */
  matches(event: KeyboardEvent): boolean;
}

export type Modifier = 'Control' | 'Alt' | 'Shift' | 'Meta';

/** The order of `keys` and of `aria`; on Apple this is `⌃ ⌥ ⇧ ⌘`. */
export const ORDER: readonly Modifier[] = ['Control', 'Alt', 'Shift', 'Meta'];
const APPLE_LABELS: Record<Modifier, string> = { Control: '⌃', Alt: '⌥', Shift: '⇧', Meta: '⌘' };
const LABELS: Record<Modifier, string> = {
  Control: 'Ctrl',
  Alt: 'Alt',
  Shift: 'Shift',
  Meta: 'Meta',
};
export const MODIFIERS = ['Mod', 'Ctrl', 'Alt', 'Shift', 'Meta'];

export function toModifier(name: string, apple: boolean): Modifier {
  if (name === 'Mod') return apple ? 'Meta' : 'Control';
  return name === 'Ctrl' ? 'Control' : (name as Modifier);
}

/**
 * Whether the event is that of the key. Option on Apple (and Shift on a digit) changes `event.key` to another
 * character; then the physical key of a letter or digit counts.
 */
function isKey(event: KeyboardEvent, key: string): boolean {
  const wanted = key === 'Space' ? ' ' : key.toLowerCase();
  const typed = event.key.toLowerCase();
  if (typed === wanted) return true;
  if (/^[a-z0-9]$/.test(typed)) return false;
  if (/^[a-z]$/.test(wanted)) return event.altKey && event.code === `Key${wanted.toUpperCase()}`;
  if (/^[0-9]$/.test(wanted)) {
    return (event.altKey || event.shiftKey) && event.code === `Digit${wanted}`;
  }
  return false;
}

/**
 * A shortcut written once for every platform. `spec` is the modifiers (`Mod`, `Ctrl`, `Alt`, `Shift`, `Meta`) and
 * one key, joined with `+`; the key is a `KeyboardEvent.key` value (`K`, `,`, `Enter`) or `Space`. `Mod` is Command
 * on Apple and Control elsewhere. The platform is read when the function is called.
 *
 * ```ts
 * protected readonly search = hxShortcut('Mod+K');
 * ```
 *
 * ```html
 * <button hx-button hx-tooltip="Search" [hxTooltipShortcut]="search.keys" [attr.aria-keyshortcuts]="search.aria">
 * ```
 *
 * @throws Error for an unknown modifier or a spec without a key.
 */
export function hxShortcut(spec: string): HxShortcut {
  const names = spec.split('+');
  const key = names.pop() ?? '';
  const unknown = names.find((name) => !MODIFIERS.includes(name));
  if (unknown !== undefined) {
    throw new Error(`hxShortcut('${spec}'): unknown modifier '${unknown}'`);
  }
  if (key === '' || MODIFIERS.includes(key)) {
    throw new Error(`hxShortcut('${spec}'): the spec must end with a key`);
  }

  const apple = isApplePlatform();
  const wanted = new Set(names.map((name) => toModifier(name, apple)));
  const modifiers = ORDER.filter((modifier) => wanted.has(modifier));
  const label = key.length === 1 ? key.toUpperCase() : key;
  const labels = apple ? APPLE_LABELS : LABELS;

  return {
    keys: [...modifiers.map((modifier) => labels[modifier]), label],
    aria: [...modifiers, label].join('+'),
    matches: (event) =>
      !event.isComposing &&
      // The Enter that ends a composition has no `isComposing` in WebKit, only this key code.
      event.keyCode !== 229 &&
      event.ctrlKey === wanted.has('Control') &&
      event.altKey === wanted.has('Alt') &&
      event.shiftKey === wanted.has('Shift') &&
      event.metaKey === wanted.has('Meta') &&
      isKey(event, key),
  };
}
