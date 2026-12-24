import type { HxRouteMenuItem } from '../route-menu';

/**
 * A group of nav-rail items under an optional uppercase section label.
 * Reuses HxRouteMenuItem for items so existing routerLink/path-driven
 * active state, breadcrumbs, and route generation keep working unchanged.
 */
export interface HxNavGroup {
  /** Uppercase section label shown above the items. Omit for an unlabeled group. */
  section?: string;
  /** Icon of the section. In the collapsed rail the section becomes one icon with a flyout of its items. */
  icon?: string;
  items: HxRouteMenuItem[];
}

/** How a flat menu is mapped onto the nav rail. */
export type HxNavStyle = 'sections' | 'tree';

/**
 * Adapts a flat HxRouteMenuItem tree (as used by HxWebLayout's `menu`
 * input) into HxNavGroup[].
 *
 * - `'sections'` (default): every top-level item with children becomes an
 *   uppercase section whose children are listed directly; consecutive
 *   top-level items without children form one unlabeled group. Deeper levels
 *   still expand inline.
 * - `'tree'`: the whole menu is one unlabeled group, so each top-level item
 *   with children renders as an expandable HxNavRailItem.
 */
export function hxNavGroupsFromMenu(
  items: HxRouteMenuItem[],
  style: HxNavStyle = 'sections',
): HxNavGroup[] {
  if (style === 'tree') return [{ items }];

  const groups: HxNavGroup[] = [];
  let plain: HxRouteMenuItem[] = [];
  const flushPlain = () => {
    if (plain.length) groups.push({ items: plain });
    plain = [];
  };

  for (const item of items) {
    if (item.items?.length) {
      flushPlain();
      groups.push({ section: item.label, icon: item.icon, items: item.items });
    } else {
      plain.push(item);
    }
  }
  flushPlain();
  return groups;
}
