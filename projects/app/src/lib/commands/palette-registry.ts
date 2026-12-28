import {
  computed,
  type EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  signal,
} from '@angular/core';
import type { HxQuickPickItem } from '@gravionlabs/helix-ui';
import { type HxCommand, HxCommandRegistry } from './command-registry';
import { HxShortcutRegistry } from '../shortcuts/shortcut-registry';

/** How the row of a palette mode was chosen. */
export interface HxPaletteRunOptions {
  /** `true` when Enter or the click came with Mod: ⌘ on macOS and iOS, Ctrl elsewhere. */
  readonly mod: boolean;
}

/**
 * A way the palette searches: the prefix character picks it, `items` lists what the rest of the query finds.
 * An app adds modes with `HxPaletteRegistry.registerMode`.
 */
export interface HxPaletteMode {
  readonly id: string;
  /** One character, or `''` for the mode without prefix. A mode registered with a taken prefix replaces that mode. */
  readonly prefix: string;
  /** Shown as a hint next to the prefix in the empty field, for example `headings`; see also `hints`. */
  readonly label: string;
  readonly placeholder?: string;
  readonly emptyMessage?: string;
  /**
   * The rows for the text after the prefix. Read inside a computed: signals it reads are tracked, and an async
   * source updates the list by setting a signal.
   */
  readonly items: (text: string) => readonly HxQuickPickItem[];
  /** `true` (default): the palette ranks the items by `text`. `false`: the mode ranks itself, its order is kept. */
  readonly filter?: boolean;
  /**
   * The key hints at the foot of the palette while the mode is active, for the text after the prefix: what Enter or
   * Mod+Enter do for its rows. `keys` are key labels as `hx-kbd` takes them. Read inside a computed like `items`.
   * They show in the place of the prefix hints, also with text in the field; an empty list shows none. A mode
   * without `hints` leaves the prefix hints in the empty field.
   */
  readonly hints?: (
    text: string,
  ) => readonly { readonly keys: readonly string[]; readonly label: string }[];
  /** Called after the palette closed, for the row that Enter or a click chose. */
  run(item: HxQuickPickItem, options: HxPaletteRunOptions): void;
}

export interface HxCommandPaletteOptions {
  /** The prefix of the built-in `commands` mode; by default `''`: the commands need no prefix. */
  readonly commandPrefix?: string;
  /** The name of the built-in `commands` mode in the hint of its prefix; by default `'commands'`. */
  readonly commandsLabel?: string;
}

const HX_COMMAND_PALETTE_OPTIONS = new InjectionToken<HxCommandPaletteOptions>(
  'HX_COMMAND_PALETTE_OPTIONS',
);

/**
 * Configures the command palette. With `commandPrefix` the commands move to a prefix, so an app can register its
 * own mode without prefix.
 *
 * ```ts
 * providers: [provideHxCommandPalette({ commandPrefix: '>' })]
 * ```
 */
export function provideHxCommandPalette(
  options: HxCommandPaletteOptions = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: HX_COMMAND_PALETTE_OPTIONS, useValue: options }]);
}

/** The id of the built-in mode that lists the commands. */
export const HX_PALETTE_MODE_COMMANDS = 'commands';

/** The most command ids `HxPaletteRegistry.recent` keeps. */
export const HX_PALETTE_RECENT_LIMIT = 8;

/** The row of a command; `keys` are the caps of its effective binding, none for an unbound command. */
function toItem(command: HxCommand, keys: readonly string[]): HxQuickPickItem {
  return {
    id: command.id,
    label: command.title,
    detail: command.detail,
    icon: command.icon,
    group: command.group,
    keys: keys.length > 0 ? keys : undefined,
  };
}

/** Ungrouped commands first, then the groups in the order of their first command. */
function groupOrder(commands: readonly HxCommand[]): HxCommand[] {
  const groups: (string | undefined)[] = [undefined];
  for (const c of commands) if (!groups.includes(c.group)) groups.push(c.group);
  return groups.flatMap((g) => commands.filter((c) => c.group === g));
}

/** The open state of the command palette and its modes. `hx-command-palette` shows it; shortcuts and buttons drive it. */
@Injectable({ providedIn: 'root' })
export class HxPaletteRegistry {
  private readonly commands = inject(HxCommandRegistry);
  private readonly shortcuts = inject(HxShortcutRegistry);
  private readonly openState = signal(false);
  private readonly queryState = signal('');
  private readonly openings = signal(0);
  private readonly modeList = signal<readonly HxPaletteMode[]>([]);

  /**
   * The ids of the commands run from the palette, newest first, at most `HX_PALETTE_RECENT_LIMIT`. The palette
   * lists them first. Helix stores nothing: an app sets it at start-up from its store and saves it when it changes.
   * Ids of commands that are not registered or not enabled stay in the list and are not shown. Running a command
   * through `HxCommandRegistry.execute` does not change it.
   */
  readonly recent = signal<readonly string[]>([]);

  /** Whether the palette is open. */
  readonly isOpen = this.openState.asReadonly();
  /** The text of the search field. */
  readonly query = this.queryState.asReadonly();
  /** Counts the `open()` calls; reading it makes a computed read the command conditions again. */
  readonly opened = this.openings.asReadonly();
  /** The registered modes, in the order of their registration. */
  readonly modes = this.modeList.asReadonly();
  /**
   * The `prefix label` hints of the modes with a prefix, shown while the field is empty, unless the active mode has
   * `hints` of its own.
   */
  readonly hints = computed(() =>
    this.modeList()
      .filter((m) => m.prefix !== '')
      .map((m) => `${m.prefix} ${m.label}`),
  );

  constructor() {
    const options = inject(HX_COMMAND_PALETTE_OPTIONS, { optional: true });
    const prefix = options?.commandPrefix ?? '';
    this.registerMode({
      id: HX_PALETTE_MODE_COMMANDS,
      prefix,
      label: options?.commandsLabel ?? 'commands',
      items: () => {
        // opening reads the conditions again, also those that read no signal
        this.opened();
        return groupOrder(this.commands.commands().filter((c) => c.enabled?.() ?? true)).map((c) =>
          toItem(c, this.shortcuts.keysOf(c.id)),
        );
      },
      run: (item) => {
        this.recent.update((ids) =>
          [item.id, ...ids.filter((id) => id !== item.id)].slice(0, HX_PALETTE_RECENT_LIMIT),
        );
        return this.commands.execute(item.id);
      },
    });
  }

  /**
   * Adds a mode. A mode with the same prefix is replaced. Returns the function that removes it again (and does
   * nothing when another mode has taken its place meanwhile).
   */
  registerMode(mode: HxPaletteMode): () => void {
    if (mode.prefix.length > 1) {
      throw new Error(`The prefix of the palette mode '${mode.id}' is at most one character.`);
    }
    this.modeList.update((list) => {
      const at = list.findIndex((m) => m.prefix === mode.prefix);
      if (at < 0) return [...list, mode];
      return list.map((m, i) => (i === at ? mode : m));
    });
    return () => this.modeList.update((list) => list.filter((m) => m !== mode));
  }

  /**
   * The mode the query selects and the text for it: the mode whose prefix is the first character, else the mode
   * without prefix with the whole query. `mode` is `undefined` when neither exists.
   */
  parse(query: string): { mode: HxPaletteMode | undefined; text: string } {
    const modes = this.modeList();
    const first = query.charAt(0);
    const prefixed = first === '' ? undefined : modes.find((m) => m.prefix === first);
    if (prefixed) return { mode: prefixed, text: query.slice(1) };
    return { mode: modes.find((m) => m.prefix === ''), text: query };
  }

  /** Opens the palette with `query` in the search field. */
  open(query = ''): void {
    this.queryState.set(query);
    this.openings.update((n) => n + 1);
    this.openState.set(true);
  }

  close(): void {
    this.openState.set(false);
  }

  /** Opens the closed palette and closes the open one. */
  toggle(): void {
    if (this.openState()) this.close();
    else this.open();
  }

  /** Sets the text of the search field; used by the palette while the user types. */
  setQuery(query: string): void {
    this.queryState.set(query);
  }
}
