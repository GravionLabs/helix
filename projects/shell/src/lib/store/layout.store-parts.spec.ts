import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxNavigationState, HxWebLayout } from '@gravionlabs/helix-app/web';
import { HxTheme } from '@gravionlabs/helix-ui';
import { HelixAppLayout, LayoutStore } from '../../public-api';

// An app that changes only some of its parts: the layout under its old selector beside code that still uses the store.
@Component({
  imports: [HelixAppLayout],
  template: '<helix-app-layout />',
})
class Host {}

describe('LayoutStore beside the parts of @gravionlabs/helix-app/web', () => {
  let fixture: ComponentFixture<Host>;
  let store: LayoutStore;
  let navigation: HxNavigationState;

  const wrapper = () =>
    (fixture.nativeElement as HTMLElement).querySelector('.layout-wrapper') as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1280,
    });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(Host);
    store = TestBed.inject(LayoutStore);
    navigation = TestBed.inject(HxNavigationState);
    await navigation.whenRestored();
    await settle();
  });

  afterEach(() => document.documentElement.classList.remove('app-dark'));

  it('renders the new layout for the old name', () => {
    expect(HelixAppLayout).toBe(HxWebLayout);
    expect((fixture.nativeElement as HTMLElement).querySelector('hx-nav-rail')).not.toBeNull();
  });

  it('agrees on dark mode', async () => {
    const theme = TestBed.inject(HxTheme);
    store.toggleDarkMode();
    await settle();
    expect(theme.dark()).toBe(true);
    expect(document.documentElement.classList).toContain('app-dark');
    theme.setDark(false);
    expect(store.isDarkTheme()).toBe(false);
  });

  it('agrees on the menu, whichever side opens it', async () => {
    store.setMenuMode('overlay');
    await settle();
    expect(wrapper().classList).toContain('layout-overlay');
    store.onMenuToggle();
    await settle();
    expect(wrapper().classList).toContain('layout-overlay-active');
    navigation.closeMobileMenu();
    await settle();
    expect(store.overlayMenuActive()).toBe(false);
    expect(store.isSidebarActive()).toBe(false);
    navigation.setMenuMode('static');
    expect(store.isStatic()).toBe(true);
  });

  it('agrees on the collapsed navigation, whichever side collapses it', async () => {
    store.toggleSidebar();
    await settle();
    expect(wrapper().classList).toContain('layout-sidebar-collapsed');
    expect(navigation.isCollapsed()).toBe(true);
    navigation.onMenuToggle();
    await settle();
    expect(store.sidebarCollapsed()).toBe(false);
    expect(wrapper().classList).not.toContain('layout-sidebar-collapsed');
  });
});
