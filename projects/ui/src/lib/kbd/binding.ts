import { isApplePlatform } from './platform';
import { MODIFIERS, ORDER, type Modifier, toModifier } from './shortcut';

/** `KeyboardEvent.key` values of a key press that is no key of a binding: modifiers, dead keys and the IME. */
const NO_KEY = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'AltGraph',
  'CapsLock',
  'Dead',
  'Fn',
  'FnLock',
  'Hyper',
  'Super',
  'OS',
  'NumLock',
  'ScrollLock',
  'Process',
  'Unidentified',
  // `+` separates the parts of a spec, so no spec spells it; `hxShortcut` rejects `Mod++`.
  '+',
]);

const SPEC_NAMES: Record<Modifier, string> = {
  Control: 'Ctrl',
  Alt: 'Alt',
  Shift: 'Shift',
  Meta: 'Meta',
};

function keyName(event: KeyboardEvent): string {
  const { key, code } = event;
  if (key === ' ') return 'Space';
  if ((event.altKey || event.shiftKey) && !/^[a-zA-Z0-9]$/.test(key)) {
    // Option on Apple and Shift change `key` to another character; the physical key of a letter or digit counts.
    const physical = /^Key([A-Z])$/.exec(code) ?? /^Digit([0-9])$/.exec(code);
    if (physical) return physical[1];
  }
  return /^[a-z]$/.test(key) ? key.toUpperCase() : key;
}

/**
 * The `hxShortcut` spec of a key event, or `null` while only modifiers are held or during an IME composition.
 * Command is `Mod` on Apple and Control is `Ctrl`; elsewhere Control is `Mod` and the Meta key is `Meta`. For every
 * binding returned, `hxShortcut(binding).matches(event)` is true. The platform is that of `isApplePlatform()`.
 */
export function hxBindingFromEvent(event: KeyboardEvent): string | null {
  if (event.isComposing || event.keyCode === 229 || NO_KEY.has(event.key) || event.key === '') {
    return null;
  }
  const apple = isApplePlatform();
  const modifiers = [
    (apple ? event.metaKey : event.ctrlKey) && 'Mod',
    apple && event.ctrlKey && 'Ctrl',
    event.altKey && 'Alt',
    event.shiftKey && 'Shift',
    !apple && event.metaKey && 'Meta',
  ].filter((name): name is string => typeof name === 'string');
  return [...modifiers, keyName(event)].join('+');
}

/**
 * One spelling of a binding, to compare two: `Mod` resolved for the platform, the modifiers in the order of
 * `hxShortcut` (`Ctrl`, `Alt`, `Shift`, `Meta`), the key case-folded. `Ctrl+K` and `Mod+K` are equal where Control is
 * the main modifier. An empty spec gives `''`.
 */
export function hxCanonicalBinding(spec: string): string {
  if (spec === '') return '';
  const names = spec.split('+');
  const key = names.pop() ?? '';
  const apple = isApplePlatform();
  const known = new Map(MODIFIERS.map((name) => [name.toLowerCase(), name]));
  const wanted = new Set(
    names
      .flatMap((name) => known.get(name.toLowerCase()) ?? [])
      .map((name) => toModifier(name, apple)),
  );
  const modifiers = ORDER.filter((modifier) => wanted.has(modifier)).map((m) => SPEC_NAMES[m]);
  return [...modifiers, key.toLowerCase()].join('+');
}

/**
 * True for a binding with Ctrl, Alt or Meta/Command (`Mod` counts), or a function key: a shortcut that does not
 * eat typed text. False for `K` and `Shift+K`, and for a spec with an unknown modifier.
 */
export function hxIsBindingAllowed(spec: string): boolean {
  const names = spec.split('+');
  const key = names.pop() ?? '';
  if (key === '' || names.some((name) => !MODIFIERS.includes(name))) return false;
  return names.some((name) => name !== 'Shift') || /^F([1-9]|1[0-9]|2[0-4])$/.test(key);
}
