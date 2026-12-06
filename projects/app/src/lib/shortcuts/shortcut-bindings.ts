import { hxCanonicalBinding } from '@gravionlabs/helix-ui';

/** Bindings by command id: an `hxShortcut` spec such as `Mod+K`, or `''` for a command without a binding. */
export type HxBindings = Readonly<Record<string, string>>;

/**
 * The binding of every command of `defaults`: its override when `overrides` has the id, else its default. An
 * override `''` removes the binding. Overrides of ids that `defaults` does not have are ignored, not dropped.
 */
export function hxEffectiveBindings(
  defaults: HxBindings,
  overrides: HxBindings,
): Record<string, string> {
  const bindings: Record<string, string> = {};
  for (const [id, binding] of Object.entries(defaults)) {
    bindings[id] = Object.hasOwn(overrides, id) ? overrides[id] : binding;
  }
  return bindings;
}

/**
 * The groups of command ids whose bindings are equal by `hxCanonicalBinding` (so `Ctrl+K` and `Mod+K` where Control
 * is the main modifier). Only groups of two or more; commands without a binding never conflict. The groups and
 * the ids in them are in the order of `bindings`.
 */
export function hxFindConflicts(bindings: HxBindings): readonly (readonly string[])[] {
  const groups = new Map<string, string[]>();
  for (const [id, binding] of Object.entries(bindings)) {
    if (binding === '') continue;
    const canonical = hxCanonicalBinding(binding);
    const group = groups.get(canonical);
    if (group) group.push(id);
    else groups.set(canonical, [id]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

/**
 * Overrides read from a file or a store: an object whose string values survive. `{}` for `null`, an array or
 * anything that is not an object.
 */
export function hxSanitizeBindings(raw: unknown): Record<string, string> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const bindings: Record<string, string> = {};
  for (const [id, binding] of Object.entries(raw)) {
    if (typeof binding === 'string') bindings[id] = binding;
  }
  return bindings;
}

const ACCELERATOR_NAMES: Readonly<Record<string, string>> = {
  Mod: 'CmdOrCtrl',
  Meta: 'Super',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
};

/**
 * The native menu accelerator of a binding (Tauri and Electron): `Mod` is `CmdOrCtrl`, `Meta` is `Super`, the arrow
 * keys are `Left`, `Right`, `Up` and `Down`; `Ctrl`, `Alt`, `Shift` and the key stay. `Mod+Shift+ArrowLeft` gives
 * `CmdOrCtrl+Shift+Left`; `''` gives `''`.
 */
export function hxAccelerator(binding: string): string {
  if (binding === '') return '';
  return binding
    .split('+')
    .map((part) => ACCELERATOR_NAMES[part] ?? (part.length === 1 ? part.toUpperCase() : part))
    .join('+');
}
