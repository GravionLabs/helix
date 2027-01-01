import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  model,
  output,
  signal,
  type TemplateRef,
  viewChild,
} from '@angular/core';
import { HxDrawer } from '@gravionlabs/helix-ui';
import {
  getHxPlatform,
  hxMobileViews,
  hxViewsFor,
  type HelixView,
  type HxPlatform,
} from '@gravionlabs/helix-app';
import { HxBottomBar, type HxBottomBarItem } from './bottom-bar';

/** A view of the mobile shell; an app may mark an entry as an action (`kind: 'action'`). */
export type HxMobileShellView = HelixView & { readonly kind?: 'view' | 'action' };

/** A horizontal swipe toward the edge of the drawer closes it from this distance (px). */
const SWIPE_DISTANCE = 48;

/** An edge swipe back starts within this distance (px) of the left edge of the shell. */
const EDGE_ZONE = 20;

/** A pointer that moved this far (px) has a direction: more down or up than sideways is a scroll. */
const DIRECTION_SLOP = 10;

/**
 * The layout of a phone app: a top bar with the menu button, the content, a bottom bar, and a drawer for
 * the sidebar views. It has no status bar and no hover tooltips. The notch, the home indicator and the
 * keyboard are kept clear with `env(safe-area-inset-*)`.
 *
 * Slots: `start` and `end` in the top bar (after the menu button and after the title), `title` in place of
 * the `heading` text, `menu-icon` in place of the `☰` of the menu button, `drawer` in the drawer and
 * `bottom` for a contextual bar below the content and above the safe area. An app without a bottom bar
 * sets `[bottomBar]="false"`, one that opens the drawer itself (through `drawerOpen`), for example to
 * show a back button on a sub-page, sets `[menuButton]="false"`.
 *
 * ```html
 * <hx-mobile-shell #shell [items]="items" [(activeId)]="viewId" [(drawerOpen)]="drawer" heading="Helix">
 *   <nav slot="drawer"><button (click)="shell.chooseView('files')">Files</button></nav>
 *   ...the view of activeId...
 * </hx-mobile-shell>
 * ```
 *
 * The body of the drawer is a column of the full height of the sheet: content of the `drawer` slot with
 * `flex: 1; min-height: 0` fills what is left, so it can keep a footer at the bottom and scroll the part above
 * it. With an `hx-grouped-list` in the drawer the sheet has the surface of the list and no padding beside it.
 *
 * With `views` (and `platform`, default `getHxPlatform()`) the bottom bar shows the views with
 * `mobilePlacement: 'bar'` in `barOrder` and the drawer lists the others (icon and label, the active one
 * marked) above the `drawer` slot. `showView(id)` activates a view of the platform and closes the drawer;
 * `selected` emits the id of every tap, an entry with `kind: 'action'` never becomes active.
 *
 * With `largeTitle` the content starts with the `heading` in large type, and the title of the top bar (the
 * `title` slot too) fades in once it scrolled out. With `edgeSwipe` a swipe from the left edge to the right,
 * longer than a third of the width, emits `back`: bind the handler of the back button to it.
 *
 * Choose it by platform: `@if (platform === 'mobile') { <hx-mobile-shell> } @else { <hx-app-shell> }`
 * (`getHxPlatform()`), never by the window width. The drawer closes on a tap outside, on a swipe toward its
 * edge, on Escape and after `chooseView`. Set `<meta name="viewport" content="..., viewport-fit=cover,
 * interactive-widget=resizes-content">` so the safe-area insets and the keyboard work.
 */
@Component({
  selector: 'hx-mobile-shell',
  imports: [HxBottomBar, HxDrawer, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'hx-mobile-shell',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel($event)',
    '(touchmove)': 'onTouchMove($event)',
  },
  templateUrl: './mobile-shell.html',
})
export class HxMobileShell {
  /** The views and actions of the bottom bar (at most five are shown); `views` wins when both are set. */
  readonly items = input<readonly HxBottomBarItem[]>([]);
  /**
   * The views of the app. The bottom bar shows `hxMobileViews(views, platform).bar`, the drawer lists the
   * others above the `drawer` slot.
   */
  readonly views = input<readonly HxMobileShellView[] | undefined>(undefined);
  /**
   * Whether the bottom bar is rendered. Without it `items` are not shown, and the drawer lists all views
   * of the platform, the ones with `mobilePlacement: 'bar'` too.
   */
  readonly bottomBar = input(true, { transform: booleanAttribute });
  /** Whether the menu button is rendered. Without it the drawer opens only through `drawerOpen`. */
  readonly menuButton = input(true, { transform: booleanAttribute });
  /** The platform the views are filtered for. */
  readonly platform = input<HxPlatform>(getHxPlatform());
  /** The id of the active view (two-way). */
  readonly activeId = model<string | null>(null);
  /** Whether the drawer is open (two-way). */
  readonly drawerOpen = model(false);
  readonly heading = input('');
  /**
   * The content starts with `heading` in large type, and the title of the top bar appears once it scrolled
   * out. Without a `heading` nothing changes.
   */
  readonly largeTitle = input(false, { transform: booleanAttribute });
  /** Whether a swipe from the left edge emits `back`. */
  readonly edgeSwipe = input(false, { transform: booleanAttribute });
  readonly menuLabel = input('Menu');
  readonly closeLabel = input('Close');
  /** CSS width of the drawer; it is read when the drawer opens. */
  readonly drawerWidth = input('min(20rem, 85vw)');
  readonly barLabel = input('Views');

  /** Emits the id of every tap on a bar or drawer entry, an action included. */
  readonly selected = output<string>();
  /** Emits once for a swipe from the left edge (`edgeSwipe`). */
  readonly back = output();

  private readonly split = computed(() => {
    const views = this.views();
    return views ? hxMobileViews(views, this.platform()) : null;
  });
  protected readonly barItems = computed<readonly HxBottomBarItem[]>(
    () => this.split()?.bar ?? this.items(),
  );
  protected readonly drawerViews = computed<readonly HxMobileShellView[]>(() => {
    if (this.bottomBar()) return this.split()?.drawer ?? [];
    return hxViewsFor(this.views() ?? [], this.platform());
  });

  protected readonly showLargeTitle = computed(() => this.largeTitle() && this.heading() !== '');
  private readonly largeTitleOut = signal(false);
  protected readonly titleHidden = computed(() => this.showLargeTitle() && !this.largeTitleOut());

  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly largeTitleElement = viewChild<ElementRef<HTMLElement>>('largeTitleElement');

  private touchX: number | null = null;
  private swipe: { id: number; x: number; y: number; scroll: boolean | null } | null = null;

  constructor() {
    afterRenderEffect((onCleanup) => {
      const title = this.largeTitleElement()?.nativeElement;
      if (!title) return;
      // Without an observer the title of the top bar stays visible.
      if (typeof IntersectionObserver === 'undefined') {
        this.largeTitleOut.set(true);
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1);
          if (entry) this.largeTitleOut.set(!entry.isIntersecting);
        },
        { root: this.content().nativeElement },
      );
      observer.observe(title);
      onCleanup(() => {
        observer.disconnect();
        this.largeTitleOut.set(false);
      });
    });
  }

  /**
   * Make a view active and close the drawer. With `views` set, an id that does not exist on the platform
   * is ignored.
   */
  showView(id: string): void {
    const views = this.views();
    if (views && !hxViewsFor(views, this.platform()).some((v) => v.id === id)) return;
    this.activeId.set(id);
    this.drawerOpen.set(false);
  }

  /** Make a view active and close the drawer: call it when a sidebar view was chosen. */
  chooseView(id: string): void {
    this.showView(id);
  }

  protected onSelect(id: string): void {
    this.selected.emit(id);
    if (this.barItems().find((i) => i.id === id)?.kind === 'action') {
      this.drawerOpen.set(false);
    } else if (this.drawerViews().find((v) => v.id === id)?.kind === 'action') {
      this.drawerOpen.set(false);
    } else {
      this.showView(id);
    }
  }

  protected asTemplate(icon: HelixView['icon']): TemplateRef<unknown> | null {
    return typeof icon === 'string' ? null : icon;
  }

  protected onPointerDown(event: PointerEvent): void {
    // A second finger ends the gesture: it is a pinch or a two-finger scroll.
    this.swipe = null;
    if (!this.edgeSwipe() || this.drawerOpen()) return;
    if (event.isPrimary === false || event.pointerType === 'mouse') return;
    const left = (event.currentTarget as HTMLElement).getBoundingClientRect().left;
    if (event.clientX - left > EDGE_ZONE) return;
    this.swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, scroll: null };
  }

  protected onPointerMove(event: PointerEvent): void {
    const swipe = this.swipe;
    if (!swipe || event.pointerId !== swipe.id || swipe.scroll !== null) return;
    const dx = Math.abs(event.clientX - swipe.x);
    const dy = Math.abs(event.clientY - swipe.y);
    if (Math.max(dx, dy) >= DIRECTION_SLOP) swipe.scroll = dy >= dx;
  }

  protected onPointerUp(event: PointerEvent): void {
    const swipe = this.swipe;
    if (!swipe || event.pointerId !== swipe.id) return;
    this.swipe = null;
    const dx = event.clientX - swipe.x;
    const width = (event.currentTarget as HTMLElement).getBoundingClientRect().width;
    if (swipe.scroll || Math.abs(event.clientY - swipe.y) >= dx || dx <= width / 3) return;
    this.back.emit();
  }

  protected onPointerCancel(event: PointerEvent): void {
    if (event.pointerId === this.swipe?.id) this.swipe = null;
  }

  /**
   * Keep the browser from panning sideways during an edge swipe, which would cancel its pointer events.
   * `touch-action` cannot do it for the edge alone: it would hold for the whole width of the content.
   */
  protected onTouchMove(event: TouchEvent): void {
    const swipe = this.swipe;
    const touch = event.changedTouches[0];
    if (!swipe || swipe.scroll || !touch) return;
    if (Math.abs(touch.clientX - swipe.x) > Math.abs(touch.clientY - swipe.y)) {
      event.preventDefault();
    }
  }

  protected onTouchStart(event: TouchEvent): void {
    this.touchX = event.changedTouches[0]?.clientX ?? null;
  }

  protected onTouchEnd(event: TouchEvent): void {
    const start = this.touchX;
    this.touchX = null;
    const end = event.changedTouches[0]?.clientX;
    if (start === null || end === undefined) return;
    const rtl = getComputedStyle(event.target as HTMLElement).direction === 'rtl';
    const delta = end - start;
    if (rtl ? delta >= SWIPE_DISTANCE : delta <= -SWIPE_DISTANCE) this.drawerOpen.set(false);
  }
}
