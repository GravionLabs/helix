import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  Injector,
  inject,
  input,
  model,
  output,
  type Signal,
  signal,
  type TemplateRef,
  viewChild,
} from '@angular/core';
import { HxTabScroller } from '../internal/tab-scroller/tab-scroller';
import { HxMenu } from '../menu/menu';
import type { HxMenuItem } from '../menu-item';

/** One tab of an `hx-tab-bar`. */
export interface HxTabBarItem {
  /** Identifies the tab; the `value` of the bar is the `id` of the active tab. */
  id: string;
  label: string;
  /** CSS classes of an icon font (as `HxMenuItem.icon`), drawn before the label. */
  icon?: string;
  /** A quiet mark after the label; the text is its tooltip and accessible text. */
  note?: string;
  /** Shown in capitals before the label, separated by a slash (e.g. the workspace). */
  group?: string;
  /** Shown in italics, as editors do for a preview tab. */
  preview?: boolean;
  /** Tooltip; the label when missing. */
  title?: string;
  /** Rings the tab (it needs the user) until the owner clears it. */
  attention?: boolean;
  /** Shows an unread mark. */
  unread?: boolean;
  /** Unsaved changes: a dot in the place of the close button (hovering the tab shows the button). */
  modified?: boolean;
  /** The file is gone: the label is struck through and the tab has the tooltip `missingTitle`. */
  missing?: boolean;
}

/** An entry of the tab context menu; `action` is reported back with the tab id by `menuAction`. */
export interface HxTabBarMenuItem {
  action: string;
  label: string;
  /** A short text shown next to the label, e.g. the key combination. */
  shortcut?: string;
  disabled?: boolean;
  /** Whether the entry is offered for the tab with this id; absent means for every tab. */
  appliesTo?: (tabId: string) => boolean;
}

/** A tab was moved inside its bar: its position `from` before the move, `to` after it. */
export interface HxTabBarMove {
  from: number;
  to: number;
}

/** A tab dragged from the bar with `groupId` `from` was dropped at position `index` of this bar. */
export interface HxTabBarReceive {
  from: string;
  id: string;
  index: number;
}

/**
 * The width in px that each of `count` tabs gets of a strip `stripWidth` px wide (rounded down so the tabs never
 * overflow because of the rounding). The bar clamps it between the tokens `tabbar.tab.minWidth` and `maxWidth`.
 */
export function tabShare(stripWidth: number, count: number): number {
  return count > 0 && stripWidth > 0 ? Math.floor(stripWidth / count) : 0;
}

/** The tab being dragged, shared by all bars so another bar can accept it. */
let activeDrag: { group: string; id: string } | null = null;

/**
 * An editor-style tab strip: tabs that the user closes, reorders (also between bars) and scrolls, without panels. The
 * app renders the content of the active tab itself. Use `hx-tabs` for a fixed set of tabs with panels.
 *
 * ```html
 * <hx-tab-bar
 *   [tabs]="tabs()"
 *   [(value)]="active"
 *   allTabsButton
 *   [menu]="menu"
 *   (closed)="close($event)"
 *   (moved)="move($event)"
 *   (menuAction)="run($event)"
 * >
 *   <button hx-button>+</button>
 * </hx-tab-bar>
 * ```
 *
 * `value` is the `id` of the active tab; choosing a tab sets it. Closing, pinning (double click), moving and menu
 * actions are reported and the app changes `tabs`. The tab strip scrolls when the tabs overflow: buttons at its ends
 * (shared with `hx-tabs` `scrollable`) and the vertical mouse wheel scroll it, `allTabsButton` lists every tab in a
 * menu, and the active tab is scrolled into view when it changes (not when only `tabs` change). A tab added in
 * the background is scrolled into view once the pointer is not over the strip.
 *
 * Keyboard (roving tabindex): Tab enters the strip at the active tab, Left/Right (Home/End) move to the previous/next
 * (first/last) tab and select it, Delete or Ctrl+W close the focused tab, the Menu key or Shift+F10 open its
 * context menu. A middle click closes a tab.
 *
 * Marks: `modified` shows a dot in the slot of the close button (hover or focus shows the button; the width never
 * changes), `missing` strikes the label through; both also show in the all-tabs menu.
 *
 * Content: `<ng-template #tabContent let-tab>` renders extra content after the label of every tab; projected content
 * sits at the right end of the bar.
 */
@Component({
  selector: 'hx-tab-bar',
  imports: [NgTemplateOutlet, HxTabScroller, HxMenu],
  templateUrl: './tab-bar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-tab-bar' },
})
export class HxTabBar {
  readonly #injector = inject(Injector);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly tabs = input.required<readonly HxTabBarItem[]>();
  /** The `id` of the active tab. */
  readonly value = model<string | null>(null);
  /** Accessible name of the tab strip. */
  readonly ariaLabel = input<string>();
  /** Identifies this bar when a tab is dragged between bars. */
  readonly groupId = input('');
  /** Entries of the context menu; none disables it. */
  readonly menu = input<readonly HxTabBarMenuItem[]>([]);
  /** A button at the right end, while the tabs overflow, opens a menu of every tab. */
  readonly allTabsButton = input(false, { transform: booleanAttribute });

  /**
   * The tabs share the width of the strip: each is at most the strip width divided by the number of tabs, between
   * the tokens `tabbar.tab.minWidth` and `maxWidth`, and labels are cut with an ellipsis. The strip scrolls only
   * when all tabs are at the minimum.
   */
  readonly fitTabs = input(false, { transform: booleanAttribute });

  /** Accessible text of the dot of a tab with `modified`. */
  readonly modifiedLabel = input('Unsaved changes');
  /** Accessible text of the unread mark of a tab with `unread`. */
  readonly unreadLabel = input('Unread');
  /** Tooltip (and text in the all-tabs menu) of a tab with `missing`. */
  readonly missingTitle = input('File missing');

  /** The close button or the middle click of a tab, or Delete / Ctrl+W on it. */
  readonly closed = output<string>();
  /** Double click on a tab. */
  readonly pinned = output<string>();
  readonly moved = output<HxTabBarMove>();
  /** A tab dragged from another bar was dropped here. */
  readonly received = output<HxTabBarReceive>();
  /** A context menu entry was chosen for the tab `id`. */
  readonly menuAction = output<{ id: string; action: string }>();

  /** Optional template for the content of a tab (`let-tab`), rendered before the label. */
  readonly tabContent = contentChild<TemplateRef<{ $implicit: HxTabBarItem }>>('tabContent');

  private readonly scroller = viewChild.required(HxTabScroller);
  private readonly tabMenu = viewChild.required<HxMenu>('tabMenu');
  protected readonly overflowing: Signal<boolean> = computed(() => this.scroller().overflowing());

  /** The `--hx-tab-fit-width` of the tab list while `fitTabs`; null otherwise (no style at all). */
  protected readonly fitWidth = computed(() =>
    this.fitTabs() ? `${tabShare(this.scroller().width(), this.tabs().length)}px` : null,
  );

  /** One column per tab, shared with its close button, and one that takes the free part of the strip. */
  protected readonly columns = computed(() => {
    const count = this.tabs().length;
    return count ? `repeat(${count}, max-content) 1fr` : '1fr';
  });

  /** The tab under the pointer, also while the pointer is over its close button (no descendant of the tab). */
  protected readonly hovered = signal<string | null>(null);
  /** The tab with a visible keyboard focus. */
  protected readonly focused = signal<string | null>(null);
  protected readonly dragging = signal<number | null>(null);
  protected readonly dropAt = signal<number | null>(null);
  /** Where a tab from another bar would land. */
  protected readonly foreignAt = signal<number | null>(null);
  protected readonly tabMenuModel = signal<readonly HxMenuItem[]>([]);

  /** The index of the tab in the tab order of the keyboard: the active one, else the first. */
  protected readonly tabbable = computed(() => {
    const at = this.tabs().findIndex((tab) => tab.id === this.value());
    return Math.max(0, at);
  });

  /** Every tab as a menu entry, for the "all tabs" menu. */
  protected readonly allTabsModel = computed<HxMenuItem[]>(() =>
    this.tabs().map((tab) => ({
      label: tab.group ? `${tab.group} / ${tab.label}` : tab.label,
      icon: tab.icon,
      active: tab.id === this.value(),
      badge: this.menuBadge(tab),
      ariaLabel:
        tab.attention || tab.modified || tab.missing || tab.note || tab.unread
          ? this.tabName(tab)
          : undefined,
      command: () => {
        this.select(tab.id);
        afterNextRender(() => this.revealActive(), { injector: this.#injector });
      },
    })),
  );

  /** The id of the active tab that was scrolled into view last; null once it is gone. */
  #revealed: string | null = null;
  /** The ids seen so far; null until the first render, whose tabs are not "added". */
  #known: Set<string> | null = null;
  /** Tabs added in the background that wait for the pointer to leave the strip. */
  #waiting: string[] = [];
  #hovering = false;

  constructor() {
    // the active tab is revealed when the active id changes or it is rendered again, not on every `tabs` update;
    // a tab added in the background is revealed once the pointer is not over the strip
    afterRenderEffect(() => {
      const active = this.value();
      const ids = this.tabs().map((tab) => tab.id);
      const known = this.#known;
      this.#known = new Set(ids);
      // a removed element gets no `mouseleave` (nor, in every browser, a `blur`)
      const present = (id: string | null) => (id !== null && ids.includes(id) ? id : null);
      this.hovered.update(present);
      this.focused.update(present);
      if (known) {
        for (const id of ids) if (!known.has(id) && id !== active) this.#waiting.push(id);
      }
      this.#waiting = this.#waiting.filter((id) => id !== active && ids.includes(id));
      const at = active === null ? -1 : ids.indexOf(active);
      if (at < 0) this.#revealed = null;
      else if (this.#revealed !== active) {
        this.#revealed = active;
        this.revealAt(at);
      }
      this.flushWaiting();
    });
    // after every render, as a label, an app's `tabContent` or the fit width can move a slot
    afterEveryRender({ mixedReadWrite: () => this.alignCloseButtons() });
    // a web font that arrives late moves the slots without a render
    void inject(DOCUMENT).fonts?.ready.then(() => this.alignCloseButtons());
  }

  /**
   * Lays each close button over the slot of its tab. The columns of the grid line them up where the slot is at the
   * end of the tab; a tab wider than its content (`fitTabs` at the minimum width) has the slot before the end. The
   * correction is the margin at the inline end, the edge the button is aligned to, also in a right-to-left page.
   */
  private alignCloseButtons(): void {
    const host = this.#host.nativeElement;
    const slots = host.querySelectorAll<HTMLElement>('.hx-tab-bar-slot');
    const buttons = host.querySelectorAll<HTMLElement>('.hx-tab-bar-close');
    const rtl = getComputedStyle(host).direction === 'rtl';
    // how far the button has to move from the inline end towards the start
    const distance = (button: DOMRect, slot: DOMRect) =>
      rtl ? slot.left - button.left : button.right - slot.right;
    const moves = [...buttons].map((button, i) => {
      const old = Number.parseFloat(button.style.marginInlineEnd) || 0;
      const off = slots[i]
        ? distance(button.getBoundingClientRect(), slots[i].getBoundingClientRect())
        : 0;
      return { button, old, next: Math.round((old + off) * 100) / 100 };
    });
    for (const { button, old, next } of moves) {
      if (Math.abs(next - old) > 0.1) button.style.marginInlineEnd = next ? `${next}px` : '';
    }
  }

  protected pointerEnter(): void {
    this.#hovering = true;
  }

  protected pointerLeave(): void {
    this.#hovering = false;
    this.flushWaiting();
  }

  private flushWaiting(): void {
    if (this.#hovering || this.#waiting.length === 0) return;
    const ids = this.tabs().map((tab) => tab.id);
    const last = this.#waiting.at(-1) as string;
    this.#waiting = [];
    this.revealAt(ids.indexOf(last));
  }

  private revealAt(index: number): void {
    const el = this.tabElements()[index];
    if (el) this.scroller().reveal(el);
  }

  protected tabName(tab: HxTabBarItem): string {
    const name = tab.group ? `${tab.group} / ${tab.label}` : tab.label;
    const marks = [
      tab.note ?? '',
      tab.attention ? 'needs attention' : '',
      tab.modified ? this.modifiedLabel().toLowerCase() : '',
      tab.missing ? this.missingTitle().toLowerCase() : '',
      tab.unread ? this.unreadLabel() : '',
    ].filter(Boolean);
    return marks.length ? `${name}, ${marks.join(', ')}` : name;
  }

  private menuBadge(tab: HxTabBarItem): string | undefined {
    const marks = [
      tab.attention ? '!' : '',
      tab.modified ? '●' : '',
      tab.missing ? this.missingTitle() : '',
      tab.unread ? '○' : '',
    ].filter(Boolean);
    return marks.length ? marks.join(' ') : undefined;
  }

  protected tooltip(tab: HxTabBarItem): string {
    return tab.missing ? this.missingTitle() : (tab.title ?? tab.label);
  }

  protected select(id: string): void {
    this.value.set(id);
  }

  private tabElements(): HTMLElement[] {
    return [...this.#host.nativeElement.querySelectorAll<HTMLElement>('.hx-tab-bar-tab')];
  }

  private revealActive(): void {
    const active = this.tabElements().find((el) => el.getAttribute('aria-selected') === 'true');
    if (active) this.scroller().reveal(active);
  }

  // drag and drop

  protected dragStart(event: DragEvent, index: number): void {
    this.dragging.set(index);
    activeDrag = { group: this.groupId(), id: this.tabs()[index].id };
    event.dataTransfer?.setData('text/plain', String(index));
    // dragged by its close button, the picture is still the whole tab
    const tab = this.tabElements()[index];
    if (tab && event.target !== tab) event.dataTransfer?.setDragImage?.(tab, 0, 0);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  private foreign(): boolean {
    return activeDrag !== null && activeDrag.group !== this.groupId();
  }

  protected dragOver(event: DragEvent, index: number): void {
    if (this.foreign()) {
      event.preventDefault();
      event.stopPropagation();
      this.foreignAt.set(index);
      return;
    }
    if (this.dragging() === null) return;
    event.preventDefault();
    this.dropAt.set(index);
  }

  /** Over the free part of the strip: a tab from another bar lands at the end. */
  protected stripOver(event: DragEvent): void {
    if (!this.foreign()) return;
    event.preventDefault();
    this.foreignAt.set(this.tabs().length);
  }

  protected stripDrop(event: DragEvent): void {
    this.drop(event, this.tabs().length);
  }

  protected drop(event: DragEvent, index: number): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.foreign()) {
      const { group, id } = activeDrag as { group: string; id: string };
      this.dragEnd();
      this.received.emit({ from: group, id, index });
      return;
    }
    const from = this.dragging();
    this.dragEnd();
    // dropped on itself, or nothing of this bar was dragged
    if (from !== null && from !== index) this.moved.emit({ from, to: index });
  }

  protected dragEnd(): void {
    this.dragging.set(null);
    this.dropAt.set(null);
    this.foreignAt.set(null);
    this.hovered.set(null);
    activeDrag = null;
  }

  // context menu

  protected openMenu(event: MouseEvent, id: string, index: number): void {
    const tab = this.tabElements()[index];
    const opener = event.currentTarget as HTMLElement;
    if (!this.showMenu(id, { x: event.clientX, y: event.clientY }, tab, opener)) return;
    event.preventDefault();
  }

  private showMenu(
    id: string,
    at: { x: number; y: number },
    tab: HTMLElement,
    opener = tab,
  ): boolean {
    const entries = this.menu().filter((item) => !item.appliesTo || item.appliesTo(id));
    if (entries.length === 0) return false;
    this.tabMenuModel.set(
      entries.map((entry) => ({
        label: entry.label,
        badge: entry.shortcut,
        disabled: entry.disabled,
        command: () => this.menuAction.emit({ id, action: entry.action }),
      })),
    );
    const menu = this.tabMenu();
    menu.hide(false);
    menu.showAt(at, tab, opener);
    return true;
  }

  // mouse and keyboard

  protected middleClick(event: MouseEvent, id: string): void {
    if (event.button !== 1) return;
    event.preventDefault();
    this.closed.emit(id);
  }

  /**
   * Notes whether the focus of the tab is visible, on focus and on keys: a key can make it visible, but not every
   * key does (a lone modifier or a shortcut). The close button and the dot of unsaved changes both follow this.
   */
  protected focus(event: Event, id: string): void {
    const visible = (event.target as HTMLElement).matches(':focus-visible');
    this.focused.set(visible ? id : null);
  }

  /** A focused close button has the keys of its tab; Enter and Space stay those of a button. */
  protected closeKey(event: KeyboardEvent, index: number): void {
    if (event.key !== 'Enter' && event.key !== ' ') this.key(event, index);
  }

  protected key(event: KeyboardEvent, index: number): void {
    const tabs = this.tabs();
    const count = tabs.length;
    const key = event.key;
    let target: number | null = null;
    if (key === 'ArrowRight') target = (index + 1) % count;
    else if (key === 'ArrowLeft') target = (index - 1 + count) % count;
    else if (key === 'Home') target = 0;
    else if (key === 'End') target = count - 1;
    if (target !== null) {
      event.preventDefault();
      this.select(tabs[target].id);
      this.tabElements()[target]?.focus();
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      this.select(tabs[index].id);
    } else if (key === 'Delete' || (key.toLowerCase() === 'w' && event.ctrlKey)) {
      event.preventDefault();
      this.closeByKey(index);
    } else if (key === 'ContextMenu' || (key === 'F10' && event.shiftKey)) {
      const tab = this.tabElements()[index];
      const box = tab.getBoundingClientRect();
      if (this.showMenu(tabs[index].id, { x: box.left, y: box.bottom }, tab))
        event.preventDefault();
    }
  }

  /** Closes the tab and moves the focus to its neighbour once the app has removed it. */
  private closeByKey(index: number): void {
    const tabs = this.tabs();
    const neighbour = tabs[index + 1] ?? tabs[index - 1];
    this.closed.emit(tabs[index].id);
    if (!neighbour) return;
    afterNextRender(
      () => {
        const at = this.tabs().findIndex((tab) => tab.id === neighbour.id);
        if (at >= 0) this.tabElements()[at]?.focus();
      },
      { injector: this.#injector },
    );
  }
}
