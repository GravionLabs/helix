import type { TemplateRef, Type } from '@angular/core';
import { getHxPlatform, getHxPlatformKind, type HxPlatform } from './platform';

/** The most items a bottom bar shows; more do not fit a phone. */
export const HX_BOTTOM_BAR_MAX_ITEMS = 5;

/** Where a view opens: in the sidebar or as a tab (ADR 0005). */
export type HelixViewPlacement = 'sidebar' | 'tab';

/** The end of the activity bar a view sits at. */
export type HelixViewPosition = 'top' | 'bottom';

/** Where a view sits in the mobile shell: the bottom bar or the drawer. */
export type HelixViewMobilePlacement = 'bar' | 'drawer';

/** The content of a view: a component type or a lazy loader of one. */
export type HelixViewContent = Type<unknown> | (() => Promise<Type<unknown>>);

/**
 * One view of the app, declared once for the desktop and the mobile shell (ADR 0005). The content is
 * supplied by the app for the `id`.
 */
export interface HelixView {
  readonly id: string;
  readonly label: string;
  /** An inline SVG template, or an icon name the app resolves through its own icon registry. */
  readonly icon: TemplateRef<unknown> | string;
  readonly placement: HelixViewPlacement;
  readonly position: HelixViewPosition;
  /** The platforms the view exists on (a platform or its kind); absent means all. */
  readonly platforms?: readonly HxPlatform[];
  /** Where the view sits on mobile; absent means the drawer. `placement` is the one on desktop and web. */
  readonly mobilePlacement?: HelixViewMobilePlacement;
  /** The order in the bottom bar; views without one come after those with one. */
  readonly barOrder?: number;
  /** The content on every platform without an entry in `platformContent`. */
  readonly content?: HelixViewContent;
  /** The content per platform kind. */
  readonly platformContent?: Partial<Record<'desktop' | 'mobile' | 'web', HelixViewContent>>;
}

/** The views that exist on the platform, in list order. */
export function hxViewsFor<V extends HelixView>(
  views: readonly V[],
  platform: HxPlatform = getHxPlatform(),
): V[] {
  const kind = getHxPlatformKind(platform);
  return views.filter(
    (view) => !view.platforms || view.platforms.some((p) => p === platform || p === kind),
  );
}

/**
 * Split the views of the platform into the bottom bar (`mobilePlacement: 'bar'`, by `barOrder`, at most
 * `HX_BOTTOM_BAR_MAX_ITEMS`) and the drawer (the rest, in list order).
 */
export function hxMobileViews<V extends HelixView>(
  views: readonly V[],
  platform: HxPlatform = getHxPlatform(),
): { bar: V[]; drawer: V[] } {
  const available = hxViewsFor(views, platform);
  const order = (view: V): number => view.barOrder ?? Number.POSITIVE_INFINITY;
  const candidates = available
    .filter((view) => view.mobilePlacement === 'bar')
    .sort((a, b) => (order(a) === order(b) ? 0 : order(a) < order(b) ? -1 : 1));
  const bar = candidates.slice(0, HX_BOTTOM_BAR_MAX_ITEMS);
  const drawer = available.filter((view) => !bar.includes(view));
  return { bar, drawer };
}

/** The content of a view on the platform: `platformContent` of its kind, else `content`. */
export function hxViewContent(
  view: HelixView,
  platform: HxPlatform = getHxPlatform(),
): HelixViewContent | undefined {
  return view.platformContent?.[getHxPlatformKind(platform)] ?? view.content;
}
