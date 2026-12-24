import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  NavigationStart,
  Router,
  RouterModule,
} from '@angular/router';
import {
  HxStatusBar,
  type HxStatusBarTone,
  HxStatusItem,
  HxStatusVersion,
} from '@gravionlabs/helix-app';
import {
  HxEnvironmentBadge,
  type HxEnvironmentValue,
  type HxMenuItem,
} from '@gravionlabs/helix-ui';
import type { HxRouteMenuItem } from '../route-menu';
import { HxNavigationState } from '../navigation-state';
import { HxNavRail } from '../nav-rail/nav-rail';
import type { HxNavGroup } from '../nav-rail/nav-rail-model';
import { type HxNavStyle, hxNavGroupsFromMenu } from '../nav-rail/nav-rail-model';
import type { HxAlertItem } from '../topbar/alert-action';
import { HxTopbar } from '../topbar/topbar';
import type { HxTopbarActionConfig } from '../topbar/topbar-model';

/** A version the status bar shows as `label: value`. */
export interface HxStatusBarVersion {
  label: string;
  value: string;
}

@Component({
  selector: 'hx-web-layout, helix-app-layout',
  host: { class: 'hx-web-layout' },
  imports: [
    CommonModule,
    HxTopbar,
    HxNavRail,
    RouterModule,
    HxStatusBar,
    HxStatusItem,
    HxStatusVersion,
    HxEnvironmentBadge,
  ],
  templateUrl: './web-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxWebLayout {
  appTitle = input('Helix');
  environment = input<HxEnvironmentValue | (string & {}) | undefined>();

  /** Page title of the header where there is no breadcrumb trail. Defaults to the route title. */
  pageTitle = input<string | undefined>();

  /**
   * Actions of the topbar, each with the zone it renders in (`start`, `center`, `end`).
   * Without input the default toolbar renders; `[]` renders no actions. Use
   * `defineTopbarActions` to change single entries of `HX_DEFAULT_TOPBAR_ACTIONS`.
   */
  topbarActions = input<HxTopbarActionConfig[] | undefined>();

  /** Alert items of the `alerts` action; the default toolbar shows alerts when there are any. */
  alerts = input<HxAlertItem[]>([]);

  /** Placeholder of the `search` action. */
  searchPlaceholder = input('Search');

  /** Text of the `search` action, on every input. */
  // oxlint-disable-next-line @angular-eslint/no-output-native -- released public output name; a rename breaks consumers
  readonly search = output<string>();

  /**
   * Nav-rail brand icon: inline SVG (`<svg>…</svg>`) or a URL to an SVG file.
   * Falls back to the default hardcoded icon when not provided.
   */
  brandIcon = input<string>();

  /** Status bar inputs */
  statusBarEnvironment = input<HxEnvironmentValue | (string & {}) | undefined>();
  statusBarNote = input<string | TemplateRef<unknown> | undefined>();
  statusBarTone = input<HxStatusBarTone>('neutral');
  statusBarVersions = input<HxStatusBarVersion[]>([]);
  statusBarBrand = input('');

  /**
   * Menu model. When provided, overrides route data.
   * Also auto-populated from ActivatedRoute.data['menu'] when used as a route component.
   */
  menu = input<HxRouteMenuItem[]>([]);

  /**
   * Nav rail style. `'sections'` (default) renders top-level items with children as
   * always-open section headings; `'tree'` keeps them as expandable folders.
   */
  navStyle = input<HxNavStyle>('sections');

  /** Explicit nav groups. When provided, they win over the mapping of `menu`. */
  navGroups = input<HxNavGroup[] | undefined>();

  store = inject(HxNavigationState);
  private activatedRoute = inject(ActivatedRoute);

  /** Resolved menu: input takes priority, then route data, then empty. */
  protected effectiveMenu = computed<HxMenuItem[]>(() => {
    const inputMenu = this.menu();
    if (inputMenu.length > 0) return inputMenu;
    return (this.activatedRoute.snapshot.data['menu'] as HxRouteMenuItem[] | undefined) ?? [];
  });

  protected effectiveNavGroups = computed(
    () =>
      this.navGroups() ??
      hxNavGroupsFromMenu(this.effectiveMenu() as HxRouteMenuItem[], this.navStyle()),
  );

  protected effectiveEnvironment = computed<HxEnvironmentValue | (string & {}) | undefined>(() => {
    const input = this.environment();
    if (input !== undefined) return input;
    return this.activatedRoute.snapshot.data['environment'];
  });

  protected noteTemplate = computed(() => {
    const note = this.statusBarNote();
    return note instanceof TemplateRef ? note : undefined;
  });

  /** The scrolling content panel; the document itself no longer scrolls. */
  private mainPanel = viewChild<ElementRef<HTMLElement>>('mainPanel');

  /** Optional so apps without the Router keep working. */
  private router = inject(Router, { optional: true });

  constructor() {
    this.resetScrollOnNavigation();
  }

  /**
   * The router's own scroll restoration only handles the window. Reset the content panel to the
   * top after each navigation, restore its offset on back/forward and leave fragment links to the
   * browser/router anchor scrolling.
   */
  private resetScrollOnNavigation(): void {
    if (!this.router) return;
    const offsets = new Map<number, number>();
    let currentId = 0;
    let restoreId: number | undefined;
    const sub = this.router.events.subscribe((event) => {
      const panel = this.mainPanel()?.nativeElement;
      if (event instanceof NavigationStart) {
        if (panel && currentId) offsets.set(currentId, panel.scrollTop);
        restoreId =
          event.navigationTrigger === 'popstate' ? event.restoredState?.navigationId : undefined;
      } else if (event instanceof NavigationEnd && panel) {
        currentId = event.id;
        if (event.urlAfterRedirects.includes('#')) return;
        panel.scrollTop = (restoreId !== undefined ? offsets.get(restoreId) : undefined) ?? 0;
        offsets.set(currentId, panel.scrollTop);
      }
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  containerClass = computed(() => ({
    'layout-overlay': this.store.menuMode() === 'overlay',
    'layout-static': this.store.menuMode() === 'static',
    'layout-overlay-active': this.store.overlayMenuActive(),
    'layout-mobile-active': this.store.mobileMenuActive(),
    'layout-sidebar-collapsed': this.store.isCollapsed(),
  }));
}
