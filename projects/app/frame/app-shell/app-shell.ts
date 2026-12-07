import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { HxSplitter } from '@gravionlabs/helix-ui';
import { getHxPlatform, hxViewsFor, type HelixView, type HxPlatform } from '@gravionlabs/helix-app';

/** The width and the collapsed state of the sidebar, as the app stores them. */
export interface HxSidebarState {
  readonly width: number;
  readonly collapsed: boolean;
}

/**
 * The layout of a desktop app: toolbar, activity bar, one sidebar, content, an optional right panel and a
 * status bar.
 *
 * ```html
 * <hx-app-shell #shell [views]="VIEWS" [(sidebarWidth)]="width" [(collapsed)]="collapsed" [(activeId)]="viewId">
 *   <hx-app-toolbar slot="toolbar">...</hx-app-toolbar>
 *   <hx-activity-bar slot="activity" [items]="hxViewsFor(VIEWS)" [activeId]="shell.activeId()"
 *     [expanded]="!shell.collapsed()" (selected)="shell.selectView($event)" />
 *   <nav slot="sidebar">...the view of activeId...</nav>
 *   <hx-tab-bar>...</hx-tab-bar>
 *   <aside slot="panel">...</aside>
 *   <hx-status-bar slot="status">...</hx-status-bar>
 * </hx-app-shell>
 * ```
 *
 * `VIEWS` is one `HelixView[]` for both shells; the app binds `hxViewsFor(VIEWS)` to the activity bar. With
 * `views` (and `platform`, default `getHxPlatform()`) `showView` and `selectView` ignore an id that is not
 * a view of the platform. Without `views` they accept any id.
 *
 * There is one sidebar: the app puts the view of `activeId` into it. `selectView` collapses the sidebar
 * when the active view is selected again and expands it for another one; `showView` only shows a view. The splitter (`hx-splitter`) is a
 * `role="separator"`: drag it, or use the arrow keys (Shift for a larger step), Home and End. The shell
 * has no tab logic: the unslotted content is the app's tab layout.
 *
 * `slot="activity-end"` is a second activity bar at the right window edge, right of `slot="panel"`; give
 * it `side="right"` (and `size="small"` for a narrow rail). It stays visible with or without the panel.
 *
 * `slot="panel"` is projected as it is. With `panelResizable` the shell wraps it in an element of
 * `panelWidth` px with an `inverse` splitter at its left edge, and `panelOpen` false hides both
 * (`togglePanel()`, `resizePanelTo()`). `fixedWidth` disables this splitter too.
 *
 * `panelId` is the view of the right panel, which the app puts into `slot="panel"`. `selectPanel` is the
 * handler of a right activity bar: it closes the panel when the open view is selected again and opens it
 * for another one; `showPanel` only shows a view. `views` does not restrict these ids. Without
 * `panelResizable` both only change the models, and the app shows or hides its panel.
 *
 * ```html
 * <hx-activity-bar slot="activity-end" side="right" size="small" [items]="items" [activeId]="shell.panelId()"
 *   [expanded]="shell.panelOpen()" (selected)="shell.selectPanel($event)" />
 * ```
 *
 * `slot="bottom"` is a panel below the content (not under the activity bar), for an output panel or the
 * panel of an editor. It shows when `bottomOpen` is true; its horizontal splitter resizes `bottomHeight`
 * with the pointer or the Up and Down keys (Shift for a larger step), Home and End.
 */
@Component({
  selector: 'hx-app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HxSplitter, NgTemplateOutlet],
  host: { class: 'hx-app-shell' },
  templateUrl: './app-shell.html',
})
export class HxAppShell {
  /** The views of the app; with it `showView` and `selectView` ignore an id that does not exist on the platform. */
  readonly views = input<readonly HelixView[] | undefined>(undefined);
  /** The platform the views are filtered for. */
  readonly platform = input<HxPlatform>(getHxPlatform());
  /** The sidebar width in px (two-way); it is kept between `minWidth` and `maxWidth`. */
  readonly sidebarWidth = model(260);
  /** Whether the sidebar is collapsed (two-way). */
  readonly collapsed = model(false);
  /** The id of the active sidebar view (two-way). */
  readonly activeId = model<string | null>(null);
  readonly minWidth = input(160, { transform: numberAttribute });
  readonly maxWidth = input(480, { transform: numberAttribute });
  /** The step of an arrow key in px; Shift multiplies it by 4. */
  readonly step = input(16, { transform: numberAttribute });
  readonly resizerLabel = input('Resize sidebar');
  /** Set to disable the pointer and keyboard resize. */
  readonly fixedWidth = input(false, { transform: booleanAttribute });

  /** The height in px of the bottom panel (two-way); it is kept between `minBottomHeight` and `maxBottomHeight`. */
  readonly bottomHeight = model(200);
  /** Whether the bottom panel (`slot="bottom"`) is open (two-way); closed hides the slot and its splitter. */
  readonly bottomOpen = model(false);
  readonly minBottomHeight = input(80, { transform: numberAttribute });
  readonly maxBottomHeight = input(480, { transform: numberAttribute });
  readonly bottomResizerLabel = input('Resize bottom panel');

  /** The width in px of the right panel (two-way); it is kept between `minPanelWidth` and `maxPanelWidth`. */
  readonly panelWidth = model(320);
  /**
   * Whether the right panel (`slot="panel"`) is open (two-way). With `panelResizable` the shell hides a
   * closed panel; without it the app does.
   */
  readonly panelOpen = model(true);
  /** The id of the view of the right panel (two-way). */
  readonly panelId = model<string | null>(null);
  readonly minPanelWidth = input(180, { transform: numberAttribute });
  readonly maxPanelWidth = input(640, { transform: numberAttribute });
  readonly panelResizerLabel = input('Resize panel');
  /** Set to let the shell size the panel: it wraps `slot="panel"` and adds a splitter. Off, the slot renders as is. */
  readonly panelResizable = input(false, { transform: booleanAttribute });

  /** Emits the width and the collapsed state whenever either changes through the shell. */
  readonly sidebarChange = output<HxSidebarState>();

  protected readonly width = computed(() => this.clamp(this.sidebarWidth()));
  protected readonly height = computed(() => this.clampHeight(this.bottomHeight()));

  protected readonly panelPx = computed(() => this.clampPanel(this.panelWidth()));

  /**
   * Select a sidebar view: the active one collapses the sidebar (when open), any other shows it and
   * expands the sidebar.
   */
  selectView(id: string): void {
    if (!this.isKnown(id)) return;
    if (id === this.activeId() && !this.collapsed()) {
      this.collapsed.set(true);
    } else {
      this.activeId.set(id);
      this.collapsed.set(false);
    }
    this.report();
  }

  /**
   * Show a sidebar view without toggling: activates it and expands the sidebar, and never collapses it.
   * For links to a view from outside the activity bar (status bar, notifications, commands).
   */
  showView(id: string): void {
    if (!this.isKnown(id)) return;
    this.activeId.set(id);
    this.collapsed.set(false);
    this.report();
  }

  /** Set the width, clamped to the minimum and the maximum. */
  resizeTo(width: number): void {
    const next = this.clamp(width);
    if (next === this.sidebarWidth()) return;
    this.sidebarWidth.set(next);
    this.report();
  }

  /** Open the bottom panel when it is closed and close it when it is open. */
  toggleBottom(): void {
    this.bottomOpen.update((open) => !open);
  }

  /** Set the height of the bottom panel, clamped to the minimum and the maximum. */
  resizeBottomTo(height: number): void {
    const next = this.clampHeight(height);
    if (next === this.bottomHeight()) return;
    this.bottomHeight.set(next);
  }

  /** Open the right panel when it is closed and close it when it is open. */
  togglePanel(): void {
    this.panelOpen.update((open) => !open);
  }

  /**
   * Select a view of the right panel: the open one closes the panel (and stays `panelId`), any other
   * shows it and opens the panel.
   */
  selectPanel(id: string): void {
    if (id === this.panelId() && this.panelOpen()) {
      this.panelOpen.set(false);
    } else {
      this.showPanel(id);
    }
  }

  /** Show a view in the right panel: activates it and opens the panel, and never closes it. */
  showPanel(id: string): void {
    // The id first: a listener of both never opens the old view.
    this.panelId.set(id);
    this.panelOpen.set(true);
  }

  /** Set the width of the right panel, clamped to the minimum and the maximum. */
  resizePanelTo(width: number): void {
    const next = this.clampPanel(width);
    if (next === this.panelWidth()) return;
    this.panelWidth.set(next);
  }

  private isKnown(id: string): boolean {
    const views = this.views();
    return !views || hxViewsFor(views, this.platform()).some((v) => v.id === id);
  }

  private clamp(width: number): number {
    return Math.min(this.maxWidth(), Math.max(this.minWidth(), Math.round(width)));
  }

  private clampHeight(height: number): number {
    return Math.min(this.maxBottomHeight(), Math.max(this.minBottomHeight(), Math.round(height)));
  }

  private clampPanel(width: number): number {
    return Math.min(this.maxPanelWidth(), Math.max(this.minPanelWidth(), Math.round(width)));
  }

  private report(): void {
    this.sidebarChange.emit({ width: this.width(), collapsed: this.collapsed() });
  }
}
