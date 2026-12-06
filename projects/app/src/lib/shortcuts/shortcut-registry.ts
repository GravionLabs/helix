import { computed, inject, Injectable, signal } from '@angular/core';
import { type HxShortcut, hxShortcut } from '@gravionlabs/helix-ui';
import { type HxCommand, HxCommandRegistry } from '../commands/command-registry';
import { type HxBindings, hxEffectiveBindings, hxFindConflicts } from './shortcut-bindings';

const NONE: readonly string[] = Object.freeze([]);

/**
 * The keyboard shortcuts of the commands: the default binding is `HxCommand.shortcut`, the user overrides it in
 * `overrides`. Everything else is computed from `overrides` and the registered commands.
 */
@Injectable({ providedIn: 'root' })
export class HxShortcutRegistry {
  private readonly commands = inject(HxCommandRegistry);

  /**
   * The bindings the user chose, by command id: `''` removes the binding, a missing id keeps the default. The app
   * restores it from its store and saves it when it changes; overrides of commands that are not registered are kept.
   */
  readonly overrides = signal<HxBindings>({});

  private readonly defaults = computed<HxBindings>(() =>
    Object.fromEntries(
      this.commands.commands().map((command) => [command.id, command.shortcut ?? '']),
    ),
  );

  /** The effective binding of every registered command; `''` for a command without one. */
  readonly bindings = computed<HxBindings>(() =>
    hxEffectiveBindings(this.defaults(), this.overrides()),
  );

  /** The groups of commands with the same binding (see `hxFindConflicts`). */
  readonly conflicts = computed(() => hxFindConflicts(this.bindings()));

  /** Resolved shortcuts by binding, so `keysOf` returns the same array while a binding is unchanged. */
  private readonly resolved = new Map<string, HxShortcut | null>();

  /** The commands with a valid binding in registration order, with the parsed binding (once per change). */
  private readonly matchers = computed(() => {
    const bindings = this.bindings();
    const parsed = new Map<string, HxShortcut | null>();
    const result: { command: HxCommand; shortcut: HxShortcut }[] = [];
    for (const command of this.commands.commands()) {
      const binding = bindings[command.id] ?? '';
      if (binding === '') continue;
      if (!parsed.has(binding)) parsed.set(binding, parse(binding));
      const shortcut = parsed.get(binding);
      if (shortcut) result.push({ command, shortcut });
    }
    return result;
  });

  /**
   * The enabled command whose effective binding matches the event. With a conflict the command registered first
   * wins; a disabled command is skipped, so the next one on the binding can match.
   */
  commandFor(event: KeyboardEvent): HxCommand | undefined {
    return this.matchers().find(
      ({ command, shortcut }) => (command.enabled?.() ?? true) && shortcut.matches(event),
    )?.command;
  }

  /**
   * Runs the command bound to the event, calls `preventDefault()` and returns `true`; without one it does
   * nothing and returns `false`. For an app that dispatches key events itself; `provideHxShortcuts` adds the
   * rules for text fields, repeats and a veto.
   */
  handle(event: KeyboardEvent): boolean {
    const command = this.commandFor(event);
    if (!command || !this.commands.execute(command.id)) return false;
    event.preventDefault();
    return true;
  }

  /** The effective binding of the command; `''` when it has none or is not registered. */
  bindingOf(id: string): string {
    return this.bindings()[id] ?? '';
  }

  /** The labels of the binding for `hx-kbd` and `hxTooltipShortcut`; empty without a binding. */
  keysOf(id: string): readonly string[] {
    return this.shortcutOf(id)?.keys ?? NONE;
  }

  /** The value for `aria-keyshortcuts`; `''` without a binding. */
  ariaOf(id: string): string {
    return this.shortcutOf(id)?.aria ?? '';
  }

  /** `true` when `overrides` has the id, also an override that unbinds the command. */
  isOverridden(id: string): boolean {
    return Object.hasOwn(this.overrides(), id);
  }

  /**
   * Binds the command to `binding`; `''` unbinds it. A binding equal to the default is stored as no override. Takes
   * the binding from no other command: a second command on it is a conflict.
   */
  assign(id: string, binding: string): void {
    const fallback = this.defaults()[id];
    this.overrides.update((overrides) => {
      const { [id]: _, ...rest } = overrides;
      return binding === fallback ? rest : { ...rest, [id]: binding };
    });
  }

  /** Drops the override of the command, so its default applies. */
  reset(id: string): void {
    this.overrides.update((overrides) => {
      const { [id]: _, ...rest } = overrides;
      return rest;
    });
  }

  /** The other commands with the same binding as the command. */
  conflictsOf(id: string): readonly string[] {
    const group = this.conflicts().find((ids) => ids.includes(id));
    return group ? group.filter((other) => other !== id) : NONE;
  }

  private shortcutOf(id: string): HxShortcut | null {
    const binding = this.bindingOf(id);
    if (binding === '') return null;
    let shortcut = this.resolved.get(binding);
    if (shortcut === undefined) {
      shortcut = parse(binding);
      this.resolved.set(binding, shortcut);
    }
    return shortcut;
  }
}

/** `null` for a spec `hxShortcut` rejects, for example a broken override from a file. */
function parse(binding: string): HxShortcut | null {
  try {
    return hxShortcut(binding);
  } catch {
    return null;
  }
}
