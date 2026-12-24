/** @deprecated Use `HxMenuMode` of `@gravionlabs/helix-app/web`. */
export type MenuMode = 'static' | 'overlay';

/**
 * @deprecated Use `HxNavigationState.setMenuMode` of `@gravionlabs/helix-app/web`.
 *
 * The layout settings the store owns. Dark mode, the primary colour, the surface and the density are not among them: they
 * belong to the theme service of helix-ui (`HxTheme`), which the store only exposes.
 */
export interface LayoutConfig {
  menuMode: MenuMode;
}

/** @deprecated Use `HxNavigationState` of `@gravionlabs/helix-app/web` and `HxLayoutState` of `@gravionlabs/helix-app`. */
export interface LayoutState {
  staticMenuDesktopInactive: boolean;
  overlayMenuActive: boolean;
  configSidebarVisible: boolean;
  mobileMenuActive: boolean;
  menuHoverActive: boolean;
  activePath: string | null;
  sidebarCollapsed: boolean;
  /** Viewport is above the mobile breakpoint (> 991px). Kept in sync on window resize. */
  desktop: boolean;
  /** Keys of the expanded nav-rail items (several can be open at once). */
  expandedKeys: string[];
}
