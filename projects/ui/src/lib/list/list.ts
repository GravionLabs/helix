import { FocusKeyManager, type FocusableOption } from '@angular/cdk/a11y';
import { hasModifierKey } from '@angular/cdk/keycodes';
import {
  afterEveryRender,
  booleanAttribute,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  forwardRef,
  HostAttributeToken,
  inject,
  Injector,
  input,
  isDevMode,
} from '@angular/core';

/** What the list is: a plain list of buttons and links, or a listbox of options. */
export type HxListRole = 'list' | 'listbox';

/** The `aria-current` value of the current row; `true` writes `aria-current="true"`. */
export type HxListRowCurrent = boolean | 'page' | 'step' | 'location' | 'date' | 'time';

/**
 * A list of rows for sidebars, search results, outlines and pickers: the container of `[hx-list-row]`. It owns
 * the keyboard: the list is one tab stop, Arrow Up and Down move between the rows (without wrapping), Home and
 * End jump to the first and last one. Disabled and `hidden` rows are skipped.
 *
 * ```html
 * <hx-list aria-label="Branches">
 *   <button hx-list-row type="button" [selected]="branch() === 'main'">main</button>
 *   <a hx-list-row routerLink="/settings" [current]="settingsOpen()">Settings</a>
 * </hx-list>
 * ```
 *
 * A row with a second action sits in an `[hxListItem]` next to its `[hxListRowAction]` buttons. Arrow Right
 * moves from the row to its actions and between them, Arrow Left and Escape go back, Arrow Up and Down go to the
 * previous and next row. Only `role="list"` takes actions.
 *
 * With `role="list"` (default) the rows keep their native roles inside a `group`, and `selected` is
 * `aria-pressed`. With `role="listbox"` the rows are `option`s and `selected` is `aria-selected`. Give the list
 * an accessible name.
 */
@Directive({
  selector: 'hx-list',
  exportAs: 'hx-list',
  host: {
    class: 'hx-list',
    // a `list` role would require `listitem` children, which would replace the rows' button and link roles
    '[attr.role]': "role() === 'listbox' ? 'listbox' : 'group'",
    '(keydown)': 'onKeydown($event)',
  },
})
export class HxList {
  /** `list` (default) or `listbox`. */
  readonly role = input<HxListRole>('list');

  private readonly allRows = contentChildren(
    forwardRef(() => HxListRow),
    { descendants: true },
  );
  /** The rows of this list, in document order, without the rows of a nested list. */
  private readonly rows = computed(() => this.allRows().filter((row) => row.list === this));

  private readonly allItems = contentChildren<HxListItem>(
    forwardRef(() => HxListItem),
    { descendants: true },
  );

  private readonly keys = new FocusKeyManager<HxListRow>(this.rows, inject(Injector))
    .withVerticalOrientation()
    .withHomeAndEnd();

  /** The row that had the focus last; it stays the tab stop. */
  private focused: HxListRow | null = null;

  constructor() {
    // after the render, so `disabled`, `hidden` and the inputs of every row are up to date
    afterEveryRender(() => this.updateTabStop());
    inject(DestroyRef).onDestroy(() => this.keys.destroy());
  }

  /** Called by a row that received the focus. */
  rowFocused(row: HxListRow): void {
    this.focused = row;
    this.keys.updateActiveItem(row);
    this.updateTabStop();
  }

  protected onKeydown(event: KeyboardEvent): void {
    // keys of other content in the list, and of the rows of a nested list, are not ours
    const row = this.rows().find((r) => r.element === event.target);
    if (!row) {
      this.onActionKeydown(event);
      return;
    }
    if (event.key === 'ArrowRight') {
      const action = row.item?.enabledActions()[0];
      if (action && !hasModifierKey(event)) {
        event.preventDefault();
        action.focus();
      }
      return;
    }
    this.keys.updateActiveItem(row);
    this.keys.onKeydown(event);
  }

  /** The keys on a row action of this list. */
  private onActionKeydown(event: KeyboardEvent): void {
    for (const item of this.allItems()) {
      const action = item.actions().find((a) => a.element === event.target);
      if (!action) continue;
      const row = item.row();
      if (item.list !== this || !row) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        this.keys.updateActiveItem(row);
        this.keys.onKeydown(event);
        return;
      }
      if (hasModifierKey(event)) return;
      const enabled = item.enabledActions();
      const index = enabled.indexOf(action);
      let target: HxListRow | HxListRowAction | undefined;
      if (event.key === 'ArrowRight') target = enabled[index + 1] ?? action;
      else if (event.key === 'ArrowLeft') target = enabled[index - 1] ?? row;
      else if (event.key === 'Escape' && !row.disabled) {
        // the key is used up here, so it does not also close a surrounding dialog or popover
        event.stopPropagation();
        target = row;
      }
      if (!target) return;
      event.preventDefault();
      target.focus();
      return;
    }
  }

  /**
   * One row is reachable with Tab: the one focused last, else the current one, else the selected one, else the
   * first.
   */
  private updateTabStop(): void {
    const rows = this.rows();
    const enabled = rows.filter((row) => !row.disabled);
    const stop =
      enabled.find((row) => row === this.focused) ??
      enabled.find((row) => row.current() !== false) ??
      enabled.find((row) => row.selected()) ??
      enabled[0];
    for (const row of rows) row.element.tabIndex = row === stop ? 0 : -1;
  }
}

/** Disabled and hidden elements take no focus from the keyboard of the list. */
function isSkipped(element: HTMLElement): boolean {
  return (
    element.matches(':disabled') ||
    element.getAttribute('aria-disabled') === 'true' ||
    element.hasAttribute('hidden')
  );
}

/**
 * A row of an `hx-list`, on a native `button` or `a`, so activation and link behaviour stay native. Put
 * `.hx-list-row-icon`, `.hx-list-row-label` (truncates) and `.hx-list-row-meta` (trailing text or badge) inside.
 *
 * `selected` sets `aria-selected` in a listbox and `aria-pressed` on a button in a list; a selected link in a
 * list gets `aria-current="true"`, because a link cannot be pressed. Left unbound, a button is a plain button.
 * `current` sets `aria-current`.
 */
@Directive({
  selector: 'button[hx-list-row], a[hx-list-row]',
  exportAs: 'hx-list-row',
  host: {
    class: 'hx-list-row',
    '[class.hx-list-row-selected]': 'selected()',
    '[class.hx-list-row-current]': 'current() !== false',
    '[attr.role]': "listbox ? 'option' : staticRole",
    '[attr.aria-selected]': 'listbox ? !!selected() : null',
    '[attr.aria-pressed]': 'ariaPressed',
    '[attr.aria-current]': 'ariaCurrent',
    '(focus)': 'list?.rowFocused(this)',
  },
})
export class HxListRow implements FocusableOption {
  /** The row is selected. */
  readonly selected = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /** The row is the current item, e.g. the open page: `true`, `'page'`, `'step'`, `'location'`, … */
  readonly current = input<HxListRowCurrent, HxListRowCurrent | '' | 'true' | null | undefined>(
    false,
    {
      transform: (value) => {
        if (value === '' || value === 'true') return true;
        return value ?? false;
      },
    },
  );

  /** The list the row belongs to. */
  readonly list = inject(HxList, { optional: true });
  /** The item wrapper of a row with actions. */
  readonly item: HxListItem | null = inject(
    forwardRef(() => HxListItem),
    { optional: true },
  );
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly staticRole = inject(new HostAttributeToken('role'), { optional: true });

  /**
   * Disabled (`disabled` or `aria-disabled="true"`) and hidden rows, also those in a hidden item, are skipped by
   * the keyboard.
   */
  get disabled(): boolean {
    return isSkipped(this.element) || !!this.item?.element.hasAttribute('hidden');
  }

  focus(): void {
    this.element.focus();
  }

  protected get listbox(): boolean {
    return this.list?.role() === 'listbox';
  }

  protected get ariaPressed(): boolean | null {
    if (this.listbox || this.element.tagName !== 'BUTTON') return null;
    return this.selected() ?? null;
  }

  protected get ariaCurrent(): string | null {
    const current = this.current();
    if (current !== false) return String(current);
    const selectedLink = !this.listbox && this.element.tagName === 'A' && this.selected();
    return selectedLink ? 'true' : null;
  }
}

/**
 * Wraps a row of an `hx-list` and its trailing actions on one line, so that the actions are siblings of the row
 * and the row stays a single `button` or `a`.
 *
 * ```html
 * <div hxListItem>
 *   <button hx-list-row type="button">main</button>
 *   <button hx-button hxListRowAction iconOnly type="button" aria-label="Remove" hx-tooltip="Remove">…</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[hxListItem]',
  exportAs: 'hxListItem',
  host: { class: 'hx-list-item' },
})
export class HxListItem {
  /** The list the item belongs to. */
  readonly list = inject(HxList, { optional: true });
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly allRows = contentChildren(HxListRow, { descendants: true });
  private readonly allActions = contentChildren<HxListRowAction>(
    forwardRef(() => HxListRowAction),
    { descendants: true },
  );

  /** The row of this item. */
  readonly row = computed(() => this.allRows().find((row) => row.item === this));
  /** The actions of this item, in document order. */
  readonly actions = computed(() => this.allActions().filter((action) => action.item === this));

  /** The actions the keyboard can reach. */
  enabledActions(): HxListRowAction[] {
    return this.actions().filter((action) => !action.disabled);
  }
}

/**
 * A second action on a row, next to the row in an `[hxListItem]`: usually an icon-only `hx-button` with an
 * `aria-label` and an `hx-tooltip`. It is not a tab stop; Arrow Right on the row reaches it. A `listbox` takes
 * no actions, because an option cannot hold a button.
 */
@Directive({
  selector: '[hxListRowAction]',
  exportAs: 'hxListRowAction',
  host: {
    class: 'hx-list-row-action',
    tabindex: '-1',
    '(focus)': 'onFocus()',
  },
})
export class HxListRowAction {
  /** The item the action belongs to. */
  readonly item = inject(HxListItem, { optional: true });
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly list = inject(HxList, { optional: true });

  constructor() {
    effect(() => {
      if (isDevMode() && this.list?.role() === 'listbox') {
        console.error(
          'hxListRowAction: not allowed in an hx-list with role="listbox", an option cannot hold a button. ' +
            'Use role="list".',
        );
      }
    });
  }

  /** Disabled and hidden actions are skipped by the keyboard. */
  get disabled(): boolean {
    return isSkipped(this.element);
  }

  focus(): void {
    this.element.focus();
  }

  /** The row of the focused action becomes the tab stop. */
  protected onFocus(): void {
    const row = this.item?.row();
    if (row) row.list?.rowFocused(row);
  }
}
