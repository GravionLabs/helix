import { DOCUMENT } from '@angular/common';
import {
  computed,
  DestroyRef,
  effect,
  ErrorHandler,
  Injectable,
  inject,
  signal,
} from '@angular/core';
import { HX_STORAGE_BACKEND, HxLayoutState, hxStorageWriter } from '@gravionlabs/helix-app';

/** How the navigation sits beside the content from 992px on. */
export type HxMenuMode = 'static' | 'overlay';

/** Above this width the rail is static and collapsible, below it is a drawer. */
const DESKTOP_MIN_WIDTH = 992;
/** The `localStorage` entries `helix-shell` wrote; each is taken over once and removed as soon as a write succeeded. */
const OLD_COLLAPSED_KEY = 'helix.nav-rail.collapsed';
const OLD_GROUPS_KEY = 'helix.nav-rail.collapsed-groups';
/** The document of the closed sections in the storage backend. */
const GROUPS_KEY = 'nav-groups';

/**
 * The state of the navigation of `HxWebLayout`: which menus are open and which path is active. What is remembered
 * goes to `HX_STORAGE_BACKEND`: the collapsed rail through `HxLayoutState`, the closed sections as a document of
 * their own. Provide `provideHxLayoutState()` to have the rail collapsed from the first render.
 */
@Injectable({ providedIn: 'root' })
export class HxNavigationState {
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly layout = inject(HxLayoutState);
  private readonly backend = inject(HX_STORAGE_BACKEND);
  private readonly errorHandler = inject(ErrorHandler);
  /** One write at a time, so a slow one cannot overtake a later one. */
  private readonly groupsWriter = hxStorageWriter(this.backend, GROUPS_KEY, {
    onError: (error) => this.errorHandler.handleError(error),
    // Also after a later write: the old value must not override a newer choice at the next start.
    onWritten: () => this.removeOld(OLD_GROUPS_KEY),
  });

  private readonly _menuMode = signal<HxMenuMode>('static');
  private readonly _overlayMenuActive = signal(false);
  private readonly _mobileMenuActive = signal(false);
  private readonly _activePath = signal<string | null>(null);
  private readonly _expandedKeys = signal<readonly string[]>([]);
  private readonly _collapsedGroups = signal<readonly string[]>([]);
  private readonly _desktop = signal(this.isDesktop());

  readonly menuMode = this._menuMode.asReadonly();
  /** Whether the navigation is open over the content (menu mode `overlay`). */
  readonly overlayMenuActive = this._overlayMenuActive.asReadonly();
  /** Whether the drawer is open (below 992px). */
  readonly mobileMenuActive = this._mobileMenuActive.asReadonly();
  readonly activePath = this._activePath.asReadonly();
  /** Keys of the expanded items; several can be open at once. */
  readonly expandedKeys = this._expandedKeys.asReadonly();
  /** Names of the sections the user closed. */
  readonly collapsedGroups = this._collapsedGroups.asReadonly();
  /** Whether the viewport is above the drawer breakpoint. */
  readonly desktop = this._desktop.asReadonly();
  readonly isStatic = computed(() => this._menuMode() === 'static');
  /** Icon-only rail. Only on desktop: the drawer always shows labels. */
  readonly isCollapsed = computed(() => this.layout.collapsed() && this._desktop());

  /** A choice made while the stored one is still read wins over it. */
  private railTouched = false;
  private groupsTouched = false;
  /** Whether the old value of the rail was applied, but is not known to be written yet. */
  private oldRailLeft = false;
  private readonly restored: Promise<unknown>;

  constructor() {
    const view = this.view;
    if (view) {
      const onResize = () => this._desktop.set(this.isDesktop());
      view.addEventListener('resize', onResize);
      inject(DestroyRef).onDestroy(() => view.removeEventListener('resize', onResize));
    }
    // The rail is written with the whole layout, so a change of any part of it can be the write that succeeds.
    effect(() => {
      this.layout.sidebarWidth();
      this.layout.collapsed();
      this.layout.activeId();
      this.layout.bottomOpen();
      this.layout.bottomHeight();
      this.layout.panelOpen();
      this.layout.panelWidth();
      this.layout.panelId();
      void this.removeOldRail();
    });
    this.restored = Promise.all([this.restoreRail(), this.restoreGroups()]);
  }

  /** Resolves when the remembered state was read; never rejects. */
  async whenRestored(): Promise<void> {
    await this.restored;
  }

  isDesktop(): boolean {
    return (this.view?.innerWidth ?? DESKTOP_MIN_WIDTH) >= DESKTOP_MIN_WIDTH;
  }

  setMenuMode(menuMode: HxMenuMode): void {
    this._menuMode.set(menuMode);
  }

  /** The menu button: opens the drawer below 992px, collapses the static rail above. */
  onMenuToggle(): void {
    if (this._menuMode() === 'overlay') this._overlayMenuActive.update((open) => !open);
    if (!this.isDesktop()) this._mobileMenuActive.update((open) => !open);
    else if (this._menuMode() === 'static') this.toggleSidebar();
  }

  closeMobileMenu(): void {
    this._overlayMenuActive.set(false);
    this._mobileMenuActive.set(false);
  }

  toggleSidebar(): void {
    this.setCollapsed(!this.layout.collapsed());
  }

  /** Collapses or expands the static rail, and remembers it. */
  setCollapsed(collapsed: boolean): void {
    this.railTouched = true;
    this.layout.setCollapsed(collapsed);
  }

  /** Says whether the viewport is above the drawer breakpoint; the next resize of the window sets it again. */
  setDesktop(desktop: boolean): void {
    this._desktop.set(desktop);
  }

  setActivePath(activePath: string | null): void {
    this._activePath.set(activePath);
  }

  setExpanded(key: string, expanded: boolean): void {
    this._expandedKeys.update((keys) => {
      if (keys.includes(key) === expanded) return keys;
      return expanded ? [...keys, key] : keys.filter((k) => k !== key);
    });
  }

  /** Closes or opens a section, and remembers it. */
  toggleGroup(name: string): void {
    this.groupsTouched = true;
    this._collapsedGroups.update((names) =>
      names.includes(name) ? names.filter((n) => n !== name) : [...names, name],
    );
    this.writeGroups();
  }

  private async restoreRail(): Promise<void> {
    await this.layout.load();
    const old = this.readOld(OLD_COLLAPSED_KEY);
    if (old === null) return;
    if (!this.railTouched) this.layout.setCollapsed(old === 'true');
    this.oldRailLeft = true;
    await this.removeOldRail();
  }

  /** Keeps the old value while it cannot be written, so a later write or the next start tries again. */
  private async removeOldRail(): Promise<void> {
    if (!this.oldRailLeft || !(await this.layout.saved())) return;
    this.oldRailLeft = false;
    this.removeOld(OLD_COLLAPSED_KEY);
  }

  private async restoreGroups(): Promise<void> {
    const old = this.readOld(OLD_GROUPS_KEY);
    try {
      const stored = old === null ? await this.backend.read(GROUPS_KEY) : null;
      const names =
        old === null ? (stored?.state === 'ok' ? stored.value['collapsed'] : []) : parse(old);
      if (!this.groupsTouched) this._collapsedGroups.set(strings(names));
    } catch (error) {
      this.errorHandler.handleError(error);
    }
    if (old === null) return;
    this.writeGroups();
    await this.groupsWriter.flush();
  }

  private writeGroups(): void {
    this.groupsWriter.write({ collapsed: [...this._collapsedGroups()] });
  }

  private readOld(key: string): string | null {
    try {
      return this.view?.localStorage.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private removeOld(key: string): void {
    try {
      this.view?.localStorage.removeItem(key);
    } catch {
      // Blocked storage: nothing could be read either.
    }
  }
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return [];
  }
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((name) => typeof name === 'string') : [];
