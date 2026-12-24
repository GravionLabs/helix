import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HX_STORAGE_BACKEND,
  HxLayoutState,
  hxMemoryStorageBackend,
  provideHxLayoutState,
} from '@gravionlabs/helix-app';
import { HxNavigationState } from './navigation-state';

const OLD_RAIL = 'helix.nav-rail.collapsed';
const OLD_GROUPS = 'helix.nav-rail.collapsed-groups';

function setWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
}

describe('HxNavigationState', () => {
  let backend: ReturnType<typeof hxMemoryStorageBackend>;
  const errors: unknown[] = [];

  function create(): HxNavigationState {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: HX_STORAGE_BACKEND, useValue: backend },
        { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
      ],
    });
    return TestBed.inject(HxNavigationState);
  }

  const stored = async (key: string) => {
    const document = await backend.read(key);
    return document.state === 'ok' ? document.value : document.state;
  };

  beforeEach(() => {
    localStorage.clear();
    errors.length = 0;
    backend = hxMemoryStorageBackend();
    setWidth(1024);
  });

  describe('collapsed rail', () => {
    it('is kept by HxLayoutState on the storage backend', async () => {
      const state = create();
      await state.whenRestored();
      state.toggleSidebar();
      expect(state.isCollapsed()).toBe(true);
      expect(TestBed.inject(HxLayoutState).collapsed()).toBe(true);
      await TestBed.inject(HxLayoutState).flush();
      expect(await stored('layout')).toMatchObject({ collapsed: true });
      expect(localStorage.getItem(OLD_RAIL)).toBeNull();

      const next = create();
      await next.whenRestored();
      expect(next.isCollapsed()).toBe(true);
    });

    it('takes over the value of helix-shell once', async () => {
      localStorage.setItem(OLD_RAIL, 'true');
      const state = create();
      await state.whenRestored();
      expect(state.isCollapsed()).toBe(true);
      expect(await stored('layout')).toMatchObject({ collapsed: true });
      expect(localStorage.getItem(OLD_RAIL)).toBeNull();

      state.toggleSidebar();
      await TestBed.inject(HxLayoutState).flush();
      const next = create();
      await next.whenRestored();
      expect(next.isCollapsed()).toBe(false);
    });

    it('lets an old "false" win over a collapsed default of the app', async () => {
      localStorage.setItem(OLD_RAIL, 'false');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideHxLayoutState({ backend, defaults: { collapsed: true } }),
          { provide: HX_STORAGE_BACKEND, useValue: backend },
        ],
      });
      const state = TestBed.inject(HxNavigationState);
      await state.whenRestored();
      expect(state.isCollapsed()).toBe(false);
      expect(await stored('layout')).toMatchObject({ collapsed: false });
    });

    it('keeps the old value while it cannot be written', async () => {
      localStorage.setItem(OLD_RAIL, 'true');
      backend = { ...backend, write: () => Promise.reject(new Error('full')) };
      const state = create();
      await state.whenRestored();
      expect(state.isCollapsed()).toBe(true);
      expect(localStorage.getItem(OLD_RAIL)).toBe('true');
      expect(errors.length).toBeGreaterThan(0);
    });

    it('lets a toggle made before the stored state was read win over the old value', async () => {
      localStorage.setItem(OLD_RAIL, 'false');
      const state = create();
      state.toggleSidebar();
      await state.whenRestored();
      expect(state.isCollapsed()).toBe(true);
      expect(localStorage.getItem(OLD_RAIL)).toBeNull();
    });
  });

  describe('closed sections', () => {
    it('are kept on the storage backend', async () => {
      const state = create();
      await state.whenRestored();
      state.toggleGroup('Admin');
      const next = create();
      await next.whenRestored();
      expect(next.collapsedGroups()).toEqual(['Admin']);
      next.toggleGroup('Admin');
      expect(await stored('nav-groups')).toEqual({ collapsed: [] });
    });

    it('keeps the last state when an earlier write is slower', async () => {
      vi.useFakeTimers();
      try {
        const memory = backend;
        const delays = [40, 5];
        backend = {
          ...memory,
          write: async (key, value) => {
            const delay = delays.shift() ?? 0;
            await new Promise((resolve) => setTimeout(resolve, delay));
            await memory.write(key, value);
          },
        };
        const state = create();
        await state.whenRestored();
        state.toggleGroup('A');
        state.toggleGroup('A');
        await vi.runAllTimersAsync();
        expect(state.collapsedGroups()).toEqual([]);
        expect(await stored('nav-groups')).toEqual({ collapsed: [] });
      } finally {
        vi.useRealTimers();
      }
    });

    it('keeps the old value of helix-shell while it cannot be written', async () => {
      localStorage.setItem(OLD_GROUPS, '["Admin"]');
      backend = { ...backend, write: () => Promise.reject(new Error('full')) };
      const state = create();
      await state.whenRestored();
      expect(state.collapsedGroups()).toEqual(['Admin']);
      expect(localStorage.getItem(OLD_GROUPS)).toBe('["Admin"]');
      expect(errors.length).toBe(1);
    });

    it('takes over the value of helix-shell once', async () => {
      localStorage.setItem(OLD_GROUPS, '["Admin", 7]');
      const state = create();
      await state.whenRestored();
      expect(state.collapsedGroups()).toEqual(['Admin']);
      expect(await stored('nav-groups')).toEqual({ collapsed: ['Admin'] });
      expect(localStorage.getItem(OLD_GROUPS)).toBeNull();
    });

    it('reads a damaged old value as no closed section', async () => {
      localStorage.setItem(OLD_GROUPS, '{');
      const state = create();
      await state.whenRestored();
      expect(state.collapsedGroups()).toEqual([]);
    });

    it('lets a choice made while reading win', async () => {
      await backend.write('nav-groups', { collapsed: ['Old'] });
      const state = create();
      state.toggleGroup('New');
      await state.whenRestored();
      expect(state.collapsedGroups()).toEqual(['New']);
    });
  });

  describe('menus', () => {
    it('opens the drawer below 992px without collapsing the rail', () => {
      const state = create();
      setWidth(991);
      state.onMenuToggle();
      expect(state.mobileMenuActive()).toBe(true);
      expect(state.isCollapsed()).toBe(false);
      state.closeMobileMenu();
      expect(state.mobileMenuActive()).toBe(false);
    });

    it('opens the navigation over the content in overlay mode', () => {
      const state = create();
      state.setMenuMode('overlay');
      state.onMenuToggle();
      expect(state.overlayMenuActive()).toBe(true);
      expect(state.isCollapsed()).toBe(false);
    });

    it('holds several expanded items and the active path', () => {
      const state = create();
      state.setExpanded('a', true);
      state.setExpanded('b', true);
      state.setExpanded('a', true);
      expect(state.expandedKeys()).toEqual(['a', 'b']);
      state.setExpanded('a', false);
      expect(state.expandedKeys()).toEqual(['b']);
      state.setActivePath('/a');
      expect(state.activePath()).toBe('/a');
    });

    it('follows the window width', () => {
      const state = create();
      state.toggleSidebar();
      setWidth(500);
      window.dispatchEvent(new Event('resize'));
      expect(state.desktop()).toBe(false);
      expect(state.isCollapsed()).toBe(false);
    });
  });
});
