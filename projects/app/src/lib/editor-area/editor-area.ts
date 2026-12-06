import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import {
  HxSplitter,
  HxTabBar,
  type HxTabBarItem,
  type HxTabBarMenuItem,
  type HxTabBarMove,
  type HxTabBarReceive,
} from '@gravionlabs/helix-ui';
import {
  type HxEditorLayoutNode,
  type HxEditorSplitDirection,
  hxResizeEditorSizes,
} from './editor-layout';
import { type HxEditorGroup, HxEditorTabs } from './editor-tabs';

/** What the app knows of a tab: the fields of `HxTabBarItem` but its `id` and `preview`, which the model decides. */
export type HxEditorTabItem = Partial<Omit<HxTabBarItem, 'id' | 'preview'>>;

/** The content of the active tab of a group: `$implicit` is the tab id, `group` the id of its group. */
export interface HxEditorTabContext {
  readonly $implicit: string;
  readonly group: number;
}

/** What `hxEditorEmpty` renders for a group without tabs; `group` is its id. */
export interface HxEditorEmptyContext {
  readonly $implicit: number;
  readonly group: number;
}

/**
 * The content of the active tab of each group of `hx-editor-area`.
 *
 * ```html
 * <ng-template hxEditorTab let-id let-group="group">...</ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[hxEditorTab]' })
export class HxEditorTabTemplate {
  readonly template = inject<TemplateRef<HxEditorTabContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: HxEditorTabTemplate,
    _context: unknown,
  ): _context is HxEditorTabContext {
    return true;
  }
}

/** What `hx-editor-area` renders for a group without tabs. */
@Directive({ selector: 'ng-template[hxEditorEmpty]' })
export class HxEditorEmptyTemplate {
  readonly template = inject<TemplateRef<HxEditorEmptyContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: HxEditorEmptyTemplate,
    _context: unknown,
  ): _context is HxEditorEmptyContext {
    return true;
  }
}

/**
 * Measures the extent in px of a split along its axis, without the gutters of its splitters, and reports it. The
 * extent follows the size of the split and the number of its children.
 */
@Directive({
  selector: '[hxEditorSplitExtent]',
  host: { class: 'hx-editor-split' },
})
export class HxEditorSplitExtent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The direction of the split. */
  readonly dir = input.required<HxEditorSplitDirection>({ alias: 'hxEditorSplitExtent' });
  /** The number of children: a new splitter changes the extent without changing the size of the split. */
  readonly count = input(0);
  readonly measured = output<number>();
  private readonly destroyRef = inject(DestroyRef);
  private last = -1;

  constructor() {
    afterRenderEffect(() => {
      this.count();
      this.dir();
      this.measure();
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(this.host);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private measure(): void {
    const row = this.dir() === 'row';
    const size = (el: Element) => {
      const box = el.getBoundingClientRect();
      return row ? box.width : box.height;
    };
    let gutters = 0;
    for (const child of Array.from(this.host.children)) {
      if (child.tagName === 'HX-SPLITTER') gutters += size(child);
    }
    const extent = Math.max(0, size(this.host) - gutters);
    if (extent === this.last) return;
    this.last = extent;
    this.measured.emit(extent);
  }
}

let nextAreaId = 0;

/** A split of the layout. */
type Split = Extract<HxEditorLayoutNode, { kind: 'split' }>;

/** The share of a split that the keyboard moves a splitter by. */
const KEY_STEP = 0.02;
/** The share neither neighbour of a splitter goes below. */
const MIN_SHARE = 0.1;

/**
 * The editor area: renders the layout of `HxEditorTabs`. A split lays its children out in a row or a column by their
 * shares with an `hx-splitter` between neighbours, a group is an `hx-tab-bar` with the content of its active tab
 * below. The user's actions (choose, close, pin, reorder, drop from another group, focus, resize) go to
 * `HxEditorTabs`, which stays the owner of the state.
 *
 * ```html
 * <hx-editor-area [tabItem]="item" [menu]="menu" (menuAction)="run($event)">
 *   <ng-template hxEditorTab let-id let-group="group">...</ng-template>
 *   <ng-template hxEditorEmpty>Open a file</ng-template>
 * </hx-editor-area>
 * ```
 *
 * Only the active tab of a group is rendered; the app keeps the state of the others. Two areas on one page do not
 * accept each other's tabs.
 */
@Component({
  selector: 'hx-editor-area',
  imports: [NgTemplateOutlet, HxTabBar, HxSplitter, HxEditorSplitExtent],
  templateUrl: './editor-area.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-editor-area' },
})
export class HxEditorArea {
  protected readonly model = inject(HxEditorTabs);
  private readonly areaId = `hx-editor-area-${++nextAreaId}`;

  /** The label, icon and marks of a tab; the id is the label while this gives none. */
  readonly tabItem = input<(id: string) => HxEditorTabItem>(() => ({}));
  /** The entries of the context menu of a tab. */
  readonly menu = input<readonly HxTabBarMenuItem[]>([]);
  /** The accessible name of each tab strip. */
  readonly ariaLabel = input<string>();
  /** A menu entry was chosen for the tab `id`. */
  readonly menuAction = output<{ id: string; action: string }>();

  protected readonly content = contentChild(HxEditorTabTemplate);
  protected readonly empty = contentChild(HxEditorEmptyTemplate);

  private readonly extents = signal<ReadonlyMap<number, number>>(new Map());
  private readonly byId = computed(() => new Map(this.model.groups().map((g) => [g.id, g])));

  protected group(id: number): HxEditorGroup | undefined {
    return this.byId().get(id);
  }

  protected barId(groupId: number): string {
    return `${this.areaId}:${groupId}`;
  }

  protected items(group: HxEditorGroup): HxTabBarItem[] {
    const known = this.tabItem();
    return group.tabs.map((tab) => ({
      label: tab.id,
      ...known(tab.id),
      id: tab.id,
      preview: !tab.pinned,
    }));
  }

  protected focused(groupId: number): boolean {
    return this.model.groups().length > 1 && this.model.focusedId() === groupId;
  }

  protected choose(id: string): void {
    this.model.activate(id);
  }

  protected move(groupId: number, event: HxTabBarMove): void {
    this.model.move(event.from, event.to, groupId);
  }

  protected receive(groupId: number, event: HxTabBarReceive): void {
    if (!event.from.startsWith(`${this.areaId}:`)) return;
    this.model.moveToGroup(event.id, groupId, event.index);
  }

  protected setExtent(splitId: number, extent: number): void {
    this.extents.update((map) => new Map(map).set(splitId, extent));
  }

  protected measured(split: Split): boolean {
    return (this.extents().get(split.id) ?? 0) > 0;
  }

  /** The size in px of the child before the splitter `index` (between child `index` and `index + 1`). */
  protected px(split: Split, index: number): number {
    return split.sizes[index] * (this.extents().get(split.id) ?? 0);
  }

  protected minPx(split: Split, index: number): number {
    return this.floor(split, index) * (this.extents().get(split.id) ?? 0);
  }

  protected maxPx(split: Split, index: number): number {
    const pair = split.sizes[index] + split.sizes[index + 1];
    return (pair - this.floor(split, index)) * (this.extents().get(split.id) ?? 0);
  }

  protected stepPx(split: Split): number {
    return KEY_STEP * (this.extents().get(split.id) ?? 0);
  }

  protected resize(split: Split, index: number, px: number): void {
    const extent = this.extents().get(split.id) ?? 0;
    if (extent <= 0) return;
    const delta = px / extent - split.sizes[index];
    const sizes = hxResizeEditorSizes(split.sizes, index, delta, MIN_SHARE);
    this.model.setSizes(split.id, sizes);
  }

  private floor(split: Split, index: number): number {
    return Math.min(MIN_SHARE, (split.sizes[index] + split.sizes[index + 1]) / 2);
  }
}
