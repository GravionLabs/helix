import { TestBed } from '@angular/core/testing';
import { HxLayoutState } from '@gravionlabs/helix-app';
import { HxNavigationState } from '@gravionlabs/helix-app/web';
import { HxTheme } from '@gravionlabs/helix-ui';
import { LayoutStore } from './layout.store';

describe('LayoutStore', () => {
  let store: InstanceType<typeof LayoutStore>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(LayoutStore);
    store.reset();
  });

  describe('initial state', () => {
    it("should have no primary by default (the preset's own)", () => {
      expect(store.primary()).toBeNull();
    });

    it('should have default density comfortable', () => {
      expect(store.density()).toBe('comfortable');
    });

    it('should have default surface null', () => {
      expect(store.surface()).toBeNull();
    });

    it('should have darkTheme false', () => {
      expect(store.darkTheme()).toBe(false);
    });

    it('should have menuMode "static"', () => {
      expect(store.menuMode()).toBe('static');
    });

    it('should have staticMenuDesktopInactive false', () => {
      expect(store.staticMenuDesktopInactive()).toBe(false);
    });

    it('should have overlayMenuActive false', () => {
      expect(store.overlayMenuActive()).toBe(false);
    });

    it('should have configSidebarVisible false', () => {
      expect(store.configSidebarVisible()).toBe(false);
    });

    it('should have mobileMenuActive false', () => {
      expect(store.mobileMenuActive()).toBe(false);
    });

    it('should have menuHoverActive false', () => {
      expect(store.menuHoverActive()).toBe(false);
    });

    it('should have activePath null', () => {
      expect(store.activePath()).toBeNull();
    });

    it('should have sidebarCollapsed false', () => {
      expect(store.sidebarCollapsed()).toBe(false);
    });
  });

  describe('computed signals', () => {
    it('isDarkTheme should reflect darkTheme', () => {
      expect(store.isDarkTheme()).toBe(false);
      store.toggleDarkMode();
      expect(store.isDarkTheme()).toBe(true);
    });

    it('isOverlay should be true when menuMode is overlay', () => {
      store.setMenuMode('overlay');
      expect(store.isOverlay()).toBe(true);
      expect(store.isStatic()).toBe(false);
    });

    it('isStatic should be true when menuMode is static', () => {
      store.setMenuMode('static');
      expect(store.isStatic()).toBe(true);
      expect(store.isOverlay()).toBe(false);
    });

    it('isSidebarActive should be true when overlayMenuActive is true', () => {
      store.setMenuMode('overlay');
      store.onMenuToggle();
      expect(store.isSidebarActive()).toBe(true);
    });

    it('isSidebarActive should be true when mobileMenuActive is true', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 500,
      });
      store.setMenuMode('static');
      store.onMenuToggle();
      expect(store.isSidebarActive()).toBe(true);
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
    });

    it('isSidebarActive should be false when all menu flags are false', () => {
      expect(store.isSidebarActive()).toBe(false);
    });

    it('isCollapsed should reflect sidebarCollapsed', () => {
      expect(store.isCollapsed()).toBe(false);
      store.toggleSidebar();
      expect(store.isCollapsed()).toBe(true);
    });
  });

  describe('toggleDarkMode()', () => {
    it('should toggle darkTheme from false to true', () => {
      store.toggleDarkMode();
      expect(store.darkTheme()).toBe(true);
    });

    it('should toggle darkTheme from true to false', () => {
      store.toggleDarkMode();
      store.toggleDarkMode();
      expect(store.darkTheme()).toBe(false);
    });
  });

  describe('setMenuMode()', () => {
    it('should set menuMode to overlay', () => {
      store.setMenuMode('overlay');
      expect(store.menuMode()).toBe('overlay');
    });

    it('should set menuMode to static', () => {
      store.setMenuMode('overlay');
      store.setMenuMode('static');
      expect(store.menuMode()).toBe('static');
    });
  });

  describe('showConfigSidebar() / hideConfigSidebar()', () => {
    it('should show config sidebar', () => {
      store.showConfigSidebar();
      expect(store.configSidebarVisible()).toBe(true);
    });

    it('should hide config sidebar', () => {
      store.showConfigSidebar();
      store.hideConfigSidebar();
      expect(store.configSidebarVisible()).toBe(false);
    });
  });

  describe('closeMobileMenu()', () => {
    it('should set overlayMenuActive, mobileMenuActive, and menuHoverActive to false', () => {
      store.setMenuMode('overlay');
      store.onMenuToggle();
      store.setMenuHoverActive(true);
      store.closeMobileMenu();
      expect(store.overlayMenuActive()).toBe(false);
      expect(store.mobileMenuActive()).toBe(false);
      expect(store.menuHoverActive()).toBe(false);
    });
  });

  describe('setActivePath()', () => {
    it('should update activePath', () => {
      store.setActivePath('/dashboard');
      expect(store.activePath()).toBe('/dashboard');
    });

    it('should set activePath to null', () => {
      store.setActivePath('/dashboard');
      store.setActivePath(null);
      expect(store.activePath()).toBeNull();
    });
  });

  describe('setMenuHoverActive()', () => {
    it('should set menuHoverActive to true', () => {
      store.setMenuHoverActive(true);
      expect(store.menuHoverActive()).toBe(true);
    });

    it('should set menuHoverActive to false', () => {
      store.setMenuHoverActive(true);
      store.setMenuHoverActive(false);
      expect(store.menuHoverActive()).toBe(false);
    });
  });

  describe('updateConfig()', () => {
    it('should apply partial config update', () => {
      store.updateConfig({ menuMode: 'overlay' });
      expect(store.menuMode()).toBe('overlay');
      expect(store.darkTheme()).toBe(false);
    });
  });

  describe('setPrimary() / setSurface()', () => {
    it('should set primary', () => {
      store.setPrimary('blue');
      expect(store.primary()).toBe('blue');
    });

    it('should set surface to a value', () => {
      store.setSurface('slate');
      expect(store.surface()).toBe('slate');
    });

    it('should set surface to null', () => {
      store.setSurface('slate');
      store.setSurface(null);
      expect(store.surface()).toBeNull();
    });
  });

  describe('reset()', () => {
    it('should restore initial state after mutations', () => {
      store.setMenuMode('overlay');
      store.showConfigSidebar();
      store.setActivePath('/test');
      store.toggleSidebar();

      store.setExpanded('a', true);
      store.setMenuHoverActive(true);
      store.reset();

      expect(store.expandedKeys()).toEqual([]);
      expect(store.menuHoverActive()).toBe(false);
      expect(store.menuMode()).toBe('static');
      expect(store.configSidebarVisible()).toBe(false);
      expect(store.activePath()).toBeNull();
      expect(store.sidebarCollapsed()).toBe(false);
    });
  });

  describe('toggleSidebar()', () => {
    it('should toggle sidebarCollapsed from false to true', () => {
      store.toggleSidebar();
      expect(store.sidebarCollapsed()).toBe(true);
    });

    it('should toggle sidebarCollapsed from true to false', () => {
      store.toggleSidebar();
      store.toggleSidebar();
      expect(store.sidebarCollapsed()).toBe(false);
    });
  });

  describe('onMenuToggle()', () => {
    it('should toggle overlayMenuActive in overlay mode', () => {
      store.setMenuMode('overlay');
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
      store.onMenuToggle();
      expect(store.overlayMenuActive()).toBe(true);
      store.onMenuToggle();
      expect(store.overlayMenuActive()).toBe(false);
    });

    it('should collapse the rail instead of hiding it in static mode on desktop', () => {
      store.setMenuMode('static');
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
      store.onMenuToggle();
      expect(store.sidebarCollapsed()).toBe(true);
      expect(store.staticMenuDesktopInactive()).toBe(false);
      store.onMenuToggle();
      expect(store.sidebarCollapsed()).toBe(false);
    });

    it('should toggle mobileMenuActive in static mode on mobile', () => {
      store.setMenuMode('static');
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 500,
      });
      store.onMenuToggle();
      expect(store.mobileMenuActive()).toBe(true);
      store.onMenuToggle();
      expect(store.mobileMenuActive()).toBe(false);
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
    });
  });

  describe('the theme service of helix-ui is the one source of dark mode, primary colour and surface', () => {
    it('reads what the service holds', () => {
      const theme = TestBed.inject(HxTheme);
      theme.setDark(true);
      theme.setPrimary('teal');
      theme.setSurface('zinc');
      expect(store.darkTheme()).toBe(true);
      expect(store.isDarkTheme()).toBe(true);
      expect(store.primary()).toBe('teal');
      expect(store.surface()).toBe('zinc');
    });

    it('writes to the service', () => {
      const theme = TestBed.inject(HxTheme);
      store.toggleDarkMode();
      store.setPrimary('rose');
      store.setSurface('stone');
      expect(theme.dark()).toBe(true);
      expect(theme.primary()).toBe('rose');
      expect(theme.surface()).toBe('stone');
    });

    it('reads and writes the preset of the service', () => {
      const theme = TestBed.inject(HxTheme);
      expect(store.preset()).toBe('helix');
      expect(store.presetNames()).toEqual(['helix', 'vitepress', 'compact']);
      store.setPreset('compact');
      expect(theme.preset()).toBe('compact');
      expect(store.density()).toBe('compact');
      expect(store.activePrimary()).toBe('indigo');
      expect(store.activeSurface()).toBeNull();
      store.setPreset('vitepress');
      expect(store.activePrimary()).toBeNull();
      expect(() => store.setPreset('poimen')).toThrow(/unknown preset/);
    });

    it('reads and writes the density of the service', () => {
      const theme = TestBed.inject(HxTheme);
      store.setDensity('compact');
      expect(theme.density()).toBe('compact');
      theme.setDensity('comfortable');
      expect(store.density()).toBe('comfortable');
    });

    it('is left alone by reset(): the colours are not layout state', () => {
      const theme = TestBed.inject(HxTheme);
      store.setPrimary('lime');
      store.toggleDarkMode();
      store.reset();
      expect(theme.primary()).toBe('lime');
      expect(theme.dark()).toBe(true);
    });
  });

  describe('dark mode effect', () => {
    it('should add app-dark class when darkTheme becomes true', () => {
      document.documentElement.classList.remove('app-dark');
      store.toggleDarkMode();
      TestBed.flushEffects();
      expect(document.documentElement.classList.contains('app-dark')).toBe(true);
    });

    it('should remove app-dark class when darkTheme becomes false', () => {
      document.documentElement.classList.add('app-dark');
      store.toggleDarkMode();
      TestBed.flushEffects();
      store.toggleDarkMode();
      TestBed.flushEffects();
      expect(document.documentElement.classList.contains('app-dark')).toBe(false);
    });
  });

  describe('isDesktop()', () => {
    it('should return true when innerWidth > 991', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
      expect(store.isDesktop()).toBe(true);
    });

    it('should return false when innerWidth <= 991', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });
      expect(store.isDesktop()).toBe(false);
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
    });
  });

  describe('collapsed state persistence', () => {
    const OLD_KEY = 'helix.nav-rail.collapsed';
    const fresh = () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      return TestBed.inject(LayoutStore);
    };

    it('remembers the collapsed rail for a new store instance', async () => {
      store.toggleSidebar();
      await TestBed.inject(HxLayoutState).flush();
      const next = fresh();
      await TestBed.inject(HxNavigationState).whenRestored();
      expect(next.sidebarCollapsed()).toBe(true);
    });

    it('takes over the value an earlier version remembered', async () => {
      localStorage.setItem(OLD_KEY, 'true');
      const next = fresh();
      await TestBed.inject(HxNavigationState).whenRestored();
      expect(next.sidebarCollapsed()).toBe(true);
    });

    it('is not overridden by the old value after reset()', async () => {
      localStorage.setItem(OLD_KEY, 'true');
      const next = fresh();
      next.reset();
      await TestBed.inject(HxNavigationState).whenRestored();
      expect(next.sidebarCollapsed()).toBe(false);
    });

    it('works without storage', () => {
      const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      const next = fresh();
      expect(next.sidebarCollapsed()).toBe(false);
      expect(() => next.toggleSidebar()).not.toThrow();
      expect(next.sidebarCollapsed()).toBe(true);
      getItem.mockRestore();
      setItem.mockRestore();
    });

    it('never reports a collapsed rail on mobile viewports', () => {
      store.toggleSidebar();
      expect(store.isCollapsed()).toBe(true);
      store.setDesktop(false);
      expect(store.isCollapsed()).toBe(false);
    });
  });
});
