import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import {
  HxDialog,
  HxKbd,
  hxBindingFromEvent,
  hxFuzzyMatch,
  hxFuzzyRank,
  HxQuickPick,
  type HxQuickPickItem,
} from '@gravionlabs/helix-ui';
import { HxCommandRegistry } from './command-registry';
import {
  HX_PALETTE_MODE_COMMANDS,
  type HxPaletteMode,
  HxPaletteRegistry,
} from './palette-registry';

/** What decides whether the list follows the query at once. */
interface ListSource {
  readonly query: string;
  readonly mode: HxPaletteMode | undefined;
  readonly opened: number;
  readonly delay: number;
}

/**
 * The command palette: the commands of `HxCommandRegistry` in a dialog at the top of the screen. Place it once in the
 * app and open it with `HxPaletteRegistry`.
 *
 * ```html
 * <hx-command-palette />
 * ```
 *
 * The first character of the query can select a mode (`HxPaletteRegistry.registerMode`); the commands are the mode
 * without prefix. Enter or a click closes the palette and then runs the item of the mode (for a command: runs it),
 * telling it whether Mod was held. Escape and a click on the mask close it. The foot shows the key hints of the active
 * mode (`HxPaletteMode.hints`), else, while the field is empty, the prefixes of the modes.
 *
 * The commands are searched by title, `keywords` and group: every match in a title is listed above those found only by
 * a keyword or the group. A `scattered` match (see `hxFuzzyMatch`) is listed only when no command matches better.
 */
@Component({
  selector: 'hx-command-palette',
  imports: [HxDialog, HxKbd, HxQuickPick],
  templateUrl: './command-palette.html',
  styleUrl: './command-palette.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxCommandPalette {
  protected readonly palette = inject(HxPaletteRegistry);
  private readonly commands = inject(HxCommandRegistry);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly picker = viewChild(HxQuickPick);
  private readonly pickerElement = viewChild(HxQuickPick, { read: ElementRef });
  /** Mod of the Enter or click that is about to pick a row. */
  private mod = false;
  /** The text each list handed to `hx-quick-pick` was made of. */
  private readonly textOfRows = new WeakMap<readonly HxQuickPickItem[], string>();
  private readonly hintsId = nextHintsId();

  /** Accessible name of the dialog. */
  readonly ariaLabel = input('Command palette');
  /** The placeholder of a mode without one of its own. */
  readonly placeholder = input('Type a command');
  /** The heading of the commands run last, shown first while the query is empty. */
  readonly recentLabel = input('Recently used');
  /** The message of an empty list, for a mode without one of its own. */
  readonly emptyMessage = input('No results');
  /** The text a screen reader hears for the number of results; see `hx-quick-pick`. */
  readonly resultsLabel = input<(count: number) => string>(
    (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
  );
  /**
   * Milliseconds between the last key and the new list; 0, the default, lists at once. The typed text shows at once.
   * Whatever the delay, Enter and the keys that move in the list act on the list of the typed text. Opening and a change
   * of the mode do not wait.
   */
  readonly delay = input(0);

  /** The text the list is made of: the query, after `delay` while the user types. */
  private readonly listed = linkedSignal<ListSource, string>({
    source: () => {
      const query = this.palette.query();
      const { mode } = this.palette.parse(query);
      return { query, mode, opened: this.palette.opened(), delay: this.delay() };
    },
    computation: (now, previous) =>
      !previous ||
      now.delay <= 0 ||
      now.mode !== previous.source.mode ||
      now.opened !== previous.source.opened
        ? now.query
        : previous.value,
  });

  protected readonly parsed = computed(() => this.palette.parse(this.listed()));
  protected readonly mode = computed(() => this.parsed().mode);
  protected readonly modePlaceholder = computed(
    () => this.mode()?.placeholder ?? this.placeholder(),
  );
  protected readonly listEmptyMessage = computed(
    () => this.mode()?.emptyMessage ?? this.emptyMessage(),
  );
  /** The hints of the active mode; `undefined` when it has none of its own. */
  protected readonly modeHints = computed(() => {
    const { mode, text } = this.parsed();
    return mode?.hints?.(text);
  });
  /** The prefixes of the modes: in the empty field of a mode without hints of its own. */
  protected readonly prefixHints = computed(() =>
    !this.modeHints() && this.palette.query() === '' ? this.palette.hints().join(', ') : '',
  );
  protected readonly describedBy = computed(() =>
    this.modeHints()?.length || this.prefixHints() ? this.hintsId : null,
  );

  /** The items of the mode; ranked here by the text after the prefix (the field holds the prefix as well). */
  protected readonly items = computed<readonly HxQuickPickItem[]>(() => {
    const { mode, text } = this.parsed();
    if (!mode) return [];
    let items = mode.items(text);
    if (mode.id === HX_PALETTE_MODE_COMMANDS) {
      const byId = new Map(items.map((i) => [i.id, i]));
      const recent = this.palette
        .recent()
        .map((id) => byId.get(id))
        .filter((i): i is HxQuickPickItem => i !== undefined);
      const rest = items.filter((i) => !recent.includes(i));
      // recent first: of two equal scores the ranking keeps this order
      items =
        text.trim() === ''
          ? [...recent.map((i) => ({ ...i, group: this.recentLabel() })), ...rest]
          : [...recent, ...rest];
    }
    if (mode.filter === false || text.trim() === '') return items;
    if (mode.id === HX_PALETTE_MODE_COMMANDS) return this.rankCommands(items, text);
    return hxFuzzyRank(items, text, (i) => i.label).map(({ item, ranges }) => ({
      ...item,
      group: undefined,
      ranges,
    }));
  });

  /** `items` as a new array for every listed text, so the rows `hx-quick-pick` has tell which text was rendered. */
  protected readonly rows = computed(() => {
    const rows = [...this.items()];
    this.textOfRows.set(rows, this.listed());
    return rows;
  });

  constructor() {
    // restarted by every key: the list follows `delay` after the last one
    effect((onCleanup) => {
      const query = this.palette.query();
      const delay = this.delay();
      if (!this.palette.isOpen() || query === this.listed()) return;
      const timer = setTimeout(() => this.applyQuery(), delay);
      onCleanup(() => clearTimeout(timer));
    });
    // in the capture phase: before hx-quick-pick picks or moves, and to see the modifiers of a pick
    effect((onCleanup) => {
      const element = this.pickerElement()?.nativeElement as HTMLElement | undefined;
      if (!element) return;
      const onKey = (event: KeyboardEvent) => this.beforeKey(event);
      const onClick = (event: MouseEvent) => (this.mod = isMod(event));
      element.addEventListener('keydown', onKey, true);
      element.addEventListener('click', onClick, true);
      onCleanup(() => {
        element.removeEventListener('keydown', onKey, true);
        element.removeEventListener('click', onClick, true);
      });
    });
    // the field belongs to hx-quick-pick: point its aria-describedby at the hints
    afterRenderEffect(() => {
      // the field is only in the document while the palette is open
      if (!this.palette.isOpen()) return;
      const id = this.describedBy();
      const input = this.host.nativeElement.ownerDocument.querySelector<HTMLInputElement>(
        'hx-quick-pick.hx-command-palette input',
      );
      if (!input) return;
      if (id) input.setAttribute('aria-describedby', id);
      else input.removeAttribute('aria-describedby');
    });
  }

  protected onVisible(visible: boolean): void {
    if (!visible) this.palette.close();
  }

  protected onPicked(item: HxQuickPickItem): void {
    const mode = this.mode();
    const mod = this.mod;
    this.mod = false;
    this.palette.close();
    mode?.run(item, { mod });
  }

  private beforeKey(event: KeyboardEvent): void {
    const toEnd = (event.key === 'Home' || event.key === 'End') && (event.ctrlKey || event.metaKey);
    if (!toEnd && !LIST_KEYS.has(event.key)) return;
    this.mod = event.key === 'Enter' && isMod(event);
    const picker = this.picker();
    // not `listed`: without a delay it follows the typed text at once, the rows only with the next render
    if (!picker || this.textOfRows.get(picker.items()) === this.palette.query()) return;
    this.applyQuery();
    // hx-quick-pick handles this key next and needs the new rows
    this.changes.detectChanges();
  }

  /** Lists the typed text now and highlights the first row of the new list. */
  private applyQuery(): void {
    this.listed.set(this.palette.query());
    this.picker()?.active.set(this.items().find((i) => !i.disabled)?.id);
  }

  /**
   * The commands that match `text` in their title, a keyword or their group: title matches first, and `scattered`
   * matches only when there is no other.
   */
  private rankCommands(items: readonly HxQuickPickItem[], text: string): HxQuickPickItem[] {
    const matches = items.flatMap((item, index) => {
      const title = hxFuzzyMatch(text, item.label);
      const keywords = this.commands.get(item.id)?.keywords ?? [];
      const [other] = [...keywords, item.group ?? '']
        .flatMap((term) => hxFuzzyMatch(text, term) ?? [])
        .sort((a, b) => b.score - a.score);
      const inTitle = title !== null && (title.kind === 'words' || other?.kind !== 'words');
      const match = inTitle ? title : other;
      return match ? [{ item, match, inTitle, index }] : [];
    });
    const words = matches.filter((m) => m.match.kind === 'words');
    return (words.length > 0 ? words : matches)
      .sort(
        (a, b) =>
          Number(b.inTitle) - Number(a.inTitle) ||
          b.match.score - a.match.score ||
          a.index - b.index,
      )
      .map(({ item, match, inTitle }) => ({
        ...item,
        group: undefined,
        // the ranges are those of the title
        ranges: inTitle ? match.ranges : [],
      }));
  }
}

/** The keys of the field that act on the list. */
const LIST_KEYS = new Set(['Enter', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']);

/** Whether Mod is held: ⌘ on Apple platforms, Ctrl elsewhere. */
function isMod({ ctrlKey, metaKey }: KeyboardEvent | MouseEvent): boolean {
  const enter = new KeyboardEvent('keydown', { key: 'Enter', ctrlKey, metaKey });
  return hxBindingFromEvent(enter)?.startsWith('Mod+') ?? false;
}

let hintsCounter = 0;
function nextHintsId(): string {
  return `hx-command-palette-hints-${hintsCounter++}`;
}
