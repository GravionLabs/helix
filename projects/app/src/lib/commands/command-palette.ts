import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { HxDialog, hxFuzzyRank, HxQuickPick, type HxQuickPickItem } from '@gravionlabs/helix-ui';
import { HX_PALETTE_MODE_COMMANDS, HxPaletteRegistry } from './palette-registry';

/**
 * The command palette: the commands of `HxCommandRegistry` in a dialog at the top of the screen. Place it once in the
 * app and open it with `HxPaletteRegistry`.
 *
 * ```html
 * <hx-command-palette />
 * ```
 *
 * The first character of the query can select a mode (`HxPaletteRegistry.registerMode`); the commands are the mode
 * without prefix. Enter or a click closes the palette and then runs the item of the mode (for a command: runs it). Escape and a click on the mask close it.
 */
@Component({
  selector: 'hx-command-palette',
  imports: [HxDialog, HxQuickPick],
  templateUrl: './command-palette.html',
  styleUrl: './command-palette.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxCommandPalette {
  protected readonly palette = inject(HxPaletteRegistry);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly hintsId = nextHintsId();

  /** Accessible name of the dialog. */
  readonly ariaLabel = input('Command palette');
  /** The placeholder of a mode without one of its own. */
  readonly placeholder = input('Type a command');
  /** The heading of the commands run last, shown first while the query is empty. */
  readonly recentLabel = input('Recently used');

  protected readonly parsed = computed(() => this.palette.parse(this.palette.query()));
  protected readonly mode = computed(() => this.parsed().mode);
  protected readonly modePlaceholder = computed(
    () => this.mode()?.placeholder ?? this.placeholder(),
  );
  protected readonly emptyMessage = computed(() => this.mode()?.emptyMessage ?? 'No results');
  protected readonly hints = computed(() =>
    this.palette.query() === '' ? this.palette.hints() : [],
  );
  protected readonly hintText = computed(() => this.hints().join(', '));
  protected readonly describedBy = computed(() => (this.hints().length > 0 ? this.hintsId : null));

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
    return hxFuzzyRank(items, text, (i) => i.label).map(({ item, ranges }) => ({
      ...item,
      group: undefined,
      ranges,
    }));
  });

  constructor() {
    // the field belongs to hx-quick-pick: point its aria-describedby at the hints
    afterRenderEffect(() => {
      const id = this.describedBy();
      // the field is only in the document while the palette is open
      if (!this.palette.isOpen()) return;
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
    this.palette.close();
    mode?.run(item);
  }
}

let hintsCounter = 0;
function nextHintsId(): string {
  return `hx-command-palette-hints-${hintsCounter++}`;
}
