import { computed, Injectable, inject, signal } from '@angular/core';
import { HxLayoutState } from '@gravionlabs/helix-app';
import { HxNavigationState } from '@gravionlabs/helix-app/web';
import {
  type HxDensity,
  type HxPrimaryColor,
  type HxSurface,
  HxTheme,
} from '@gravionlabs/helix-ui';
import type { LayoutConfig, MenuMode } from './layout.models';

/**
 * The layout state under its old name. It holds nothing that the parts of `@gravionlabs/helix-app/web` also hold:
 * menus and the active path are those of `HxNavigationState`, the collapsed rail is that of `HxLayoutState` (which
 * remembers it in `HX_STORAGE_BACKEND`), and theme values are those of `HxTheme`. Only what no new part knows
 * (`configSidebarVisible`, `menuHoverActive`, `staticMenuDesktopInactive`) is kept here.
 *
 * @deprecated Use `HxNavigationState` of `@gravionlabs/helix-app/web` for the menus, `HxLayoutState` of
 * `@gravionlabs/helix-app` for what is remembered and `HxTheme` of `@gravionlabs/helix-ui` for the theme.
 */
@Injectable({ providedIn: 'root' })
export class LayoutStore {
  private readonly navigation = inject(HxNavigationState);
  private readonly layout = inject(HxLayoutState);
  private readonly theme = inject(HxTheme);

  private readonly _configSidebarVisible = signal(false);
  private readonly _menuHoverActive = signal(false);

  readonly menuMode = this.navigation.menuMode;
  readonly staticMenuDesktopInactive = signal(false).asReadonly();
  readonly overlayMenuActive = this.navigation.overlayMenuActive;
  readonly configSidebarVisible = this._configSidebarVisible.asReadonly();
  readonly mobileMenuActive = this.navigation.mobileMenuActive;
  readonly menuHoverActive = this._menuHoverActive.asReadonly();
  readonly activePath = this.navigation.activePath;
  readonly sidebarCollapsed = this.layout.collapsed;
  /** Viewport is above the mobile breakpoint (> 991px). Kept in sync on window resize. */
  readonly desktop = this.navigation.desktop;
  /** Keys of the expanded nav-rail items (several can be open at once). */
  readonly expandedKeys = computed(() => [...this.navigation.expandedKeys()]);

  /** Dark mode, primary colour and surface live in the theme service of helix-ui; these are its values. */
  readonly darkTheme = computed(() => this.theme.dark());
  readonly primary = computed(() => this.theme.primary());
  readonly surface = computed(() => this.theme.surface());
  readonly density = computed(() => this.theme.density());
  readonly preset = computed(() => this.theme.preset());
  readonly presetNames = computed(() => this.theme.presetNames);
  readonly activePrimary = computed(() => this.theme.activePrimary());
  readonly activeSurface = computed(() => this.theme.activeSurface());
  readonly isDarkTheme = computed(() => this.theme.dark());
  readonly isOverlay = computed(() => this.menuMode() === 'overlay');
  readonly isStatic = this.navigation.isStatic;
  readonly isSidebarActive = computed(() => this.overlayMenuActive() || this.mobileMenuActive());
  /** Icon-only rail. Only applies on desktop — the mobile drawer always shows labels. */
  readonly isCollapsed = this.navigation.isCollapsed;

  toggleDarkMode(): void {
    this.theme.toggleDark();
  }

  setMenuMode(menuMode: MenuMode): void {
    this.navigation.setMenuMode(menuMode);
  }

  showConfigSidebar(): void {
    this._configSidebarVisible.set(true);
  }

  hideConfigSidebar(): void {
    this._configSidebarVisible.set(false);
  }

  onMenuToggle(): void {
    this.navigation.onMenuToggle();
  }

  closeMobileMenu(): void {
    this.navigation.closeMobileMenu();
    this._menuHoverActive.set(false);
  }

  setActivePath(activePath: string | null): void {
    this.navigation.setActivePath(activePath);
  }

  setExpanded(key: string, expanded: boolean): void {
    this.navigation.setExpanded(key, expanded);
  }

  toggleSidebar(): void {
    this.navigation.toggleSidebar();
  }

  setMenuHoverActive(menuHoverActive: boolean): void {
    this._menuHoverActive.set(menuHoverActive);
  }

  updateConfig(config: Partial<LayoutConfig>): void {
    if (config.menuMode) this.setMenuMode(config.menuMode);
  }

  setPrimary(primary: HxPrimaryColor | null): void {
    this.theme.setPrimary(primary);
  }

  setSurface(surface: HxSurface | null): void {
    this.theme.setSurface(surface);
  }

  setDensity(density: HxDensity): void {
    this.theme.setDensity(density);
  }

  setPreset(preset: string): void {
    this.theme.setPreset(preset);
  }

  isDesktop(): boolean {
    return this.navigation.isDesktop();
  }

  setDesktop(desktop: boolean): void {
    this.navigation.setDesktop(desktop);
  }

  /** Back to the initial layout; the rail is expanded again, also in what is remembered. The theme stays. */
  reset(): void {
    this.setMenuMode('static');
    this.closeMobileMenu();
    this.hideConfigSidebar();
    this.setActivePath(null);
    for (const key of this.expandedKeys()) this.setExpanded(key, false);
    this.navigation.setCollapsed(false);
    this.setDesktop(this.isDesktop());
  }
}
