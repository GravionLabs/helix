import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { HxMenuItem } from '@gravionlabs/helix-ui';
import { HxNavigationState } from '../navigation-state';
import { HxStatusBar, HxStatusItem, HxStatusVersion } from '@gravionlabs/helix-app';
import { HxEnvironmentBadge } from '@gravionlabs/helix-ui';
import { HxTopbar } from '../topbar/topbar';
import { HxWebLayout } from './web-layout';

describe('HxWebLayout', () => {
  let component: HxWebLayout;
  let fixture: ComponentFixture<HxWebLayout>;
  let store: InstanceType<typeof HxNavigationState>;

  beforeEach(async () => {
    localStorage.clear();
    // Override template, imports and styles BEFORE compileComponents() to prevent jsdom from
    // choking on HxConfig CSS that uses `border: solid var(--surface-border)`. The computed
    // signals under test live on the class and need no rendered child components.
    await TestBed.configureTestingModule({
      imports: [HxWebLayout],
      providers: [provideRouter([])],
    })
      .overrideComponent(HxWebLayout, {
        set: { template: '<div></div>', imports: [] },
      })
      .compileComponents();

    store = TestBed.inject(HxNavigationState);

    fixture = TestBed.createComponent(HxWebLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default appTitle "Helix"', () => {
    expect(component.appTitle()).toBe('Helix');
  });

  it('should reflect custom appTitle input', () => {
    fixture.componentRef.setInput('appTitle', 'MY APP');
    expect(component.appTitle()).toBe('MY APP');
  });

  it('brandIcon() should reflect input', () => {
    expect(component.brandIcon()).toBeUndefined();
    fixture.componentRef.setInput('brandIcon', '<svg><path d="..." /></svg>');
    expect(component.brandIcon()).toBe('<svg><path d="..." /></svg>');
  });

  it('containerClass() should have layout-static when menuMode is static', () => {
    store.setMenuMode('static');
    const classes = component.containerClass();
    expect(classes['layout-static']).toBe(true);
    expect(classes['layout-overlay']).toBe(false);
  });

  it('containerClass() should have layout-overlay when menuMode is overlay', () => {
    store.setMenuMode('overlay');
    const classes = component.containerClass();
    expect(classes['layout-overlay']).toBe(true);
    expect(classes['layout-static']).toBe(false);
  });

  it('containerClass() should have layout-mobile-active when mobileMenuActive is true', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 500 });
    store.setMenuMode('static');
    store.onMenuToggle();
    const classes = component.containerClass();
    expect(classes['layout-mobile-active']).toBe(true);
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  it('containerClass() should have layout-overlay-active when overlayMenuActive is true', () => {
    store.setMenuMode('overlay');
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
    store.onMenuToggle();
    const classes = component.containerClass();
    expect(classes['layout-overlay-active']).toBe(true);
  });

  it('containerClass() should have layout-sidebar-collapsed when sidebarCollapsed is true', () => {
    store.toggleSidebar();
    const classes = component.containerClass();
    expect(classes['layout-sidebar-collapsed']).toBe(true);
  });

  it('containerClass() should not have layout-sidebar-collapsed when sidebarCollapsed is false', () => {
    const classes = component.containerClass();
    expect(classes['layout-sidebar-collapsed']).toBe(false);
  });

  it('effectiveMenu() should return empty array when no input or route data', () => {
    const priv = component as unknown as { effectiveMenu: () => HxMenuItem[] };
    expect(priv.effectiveMenu()).toEqual([]);
  });

  it('effectiveMenu() should return input menu when set', () => {
    const menu = [{ label: 'Home', routerLink: ['/'] }];
    fixture.componentRef.setInput('menu', menu);
    expect((component as unknown as { effectiveMenu: () => HxMenuItem[] }).effectiveMenu()).toEqual(
      menu,
    );
  });

  describe('nav groups', () => {
    const menu = [
      { label: 'Dashboard', path: '/dashboard' },
      { label: 'Components', items: [{ label: 'Button', path: '/uikit/button' }] },
    ];
    const groups = () =>
      (component as unknown as { effectiveNavGroups: () => unknown[] }).effectiveNavGroups();

    it('navStyle defaults to "sections"', () => {
      fixture.componentRef.setInput('menu', menu);
      expect(groups()).toEqual([
        { items: [menu[0]] },
        { section: 'Components', items: menu[1].items },
      ]);
    });

    it('navStyle "tree" keeps a single unlabeled group', () => {
      fixture.componentRef.setInput('menu', menu);
      fixture.componentRef.setInput('navStyle', 'tree');
      expect(groups()).toEqual([{ items: menu }]);
    });

    it('explicit navGroups win over the mapped menu', () => {
      const explicit = [{ section: 'Mine', items: [{ label: 'X', path: '/x' }] }];
      fixture.componentRef.setInput('menu', menu);
      fixture.componentRef.setInput('navGroups', explicit);
      expect(groups()).toEqual(explicit);
    });
  });

  it('should pass a custom environment through effectiveEnvironment', () => {
    const custom = { label: 'Sample data', severity: 'warn' } as const;
    fixture.componentRef.setInput('environment', custom);
    const priv = component as unknown as { effectiveEnvironment: () => unknown };
    expect(priv.effectiveEnvironment()).toEqual(custom);
  });

  it('should accept a custom statusBarEnvironment', () => {
    const custom = { label: 'Sample data', severity: 'info' } as const;
    fixture.componentRef.setInput('statusBarEnvironment', custom);
    expect(component.statusBarEnvironment()).toEqual(custom);
  });
});

@Component({
  imports: [HxWebLayout],
  template: `
    <ng-template #tpl>Docs <a href="/docs">here</a></ng-template>
    <hx-web-layout [statusBarBrand]="brand()" [statusBarEnvironment]="environment()" [statusBarTone]="tone()" [statusBarVersions]="versions()" [statusBarNote]="useTemplate() ? tpl : 'Plain note'">
      @if (withEnd()) {
        <button hxStatusBarEnd type="button">Help</button>
      }
    </hx-web-layout>
  `,
})
class LayoutHostComponent {
  useTemplate = signal(false);
  withEnd = signal(true);
  brand = signal('');
  environment = signal<string | undefined>(undefined);
  tone = signal<'neutral' | 'staging'>('neutral');
  versions = signal<{ label: string; value: string }[]>([]);
}

describe('HxWebLayout status bar forwarding', () => {
  let fixture: ComponentFixture<LayoutHostComponent>;
  let host: LayoutHostComponent;

  const note = (): HTMLElement =>
    fixture.nativeElement.querySelector('.hx-status-start hx-status-item');
  const end = (): HTMLElement => fixture.nativeElement.querySelector('.hx-status-end');

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LayoutHostComponent],
      providers: [provideRouter([])],
    })
      .overrideComponent(HxWebLayout, {
        // Real template; only the status bar is real. Topbar, nav-rail and router-outlet are
        // left unknown (their CSS chokes jsdom), hence the schema.
        set: {
          imports: [
            HxStatusBar,
            HxStatusItem,
            HxStatusVersion,
            HxEnvironmentBadge,
            NgTemplateOutlet,
          ],
          schemas: [NO_ERRORS_SCHEMA],
        },
      })
      .compileComponents();
    fixture = TestBed.createComponent(LayoutHostComponent);
    host = fixture.componentInstance;
  });

  it('projects [hxStatusBarEnd] content into the status bar end slot', async () => {
    await render();
    expect(end().querySelector('button')?.textContent).toContain('Help');
  });

  it('leaves the end slot empty when no content is projected', async () => {
    host.withEnd.set(false);
    await render();
    expect(end().children.length).toBe(0);
    expect(Array.from(end().childNodes).filter((n) => n.nodeType === Node.TEXT_NODE)).toEqual([]);
  });

  it('shows brand, environment and note as items, in this order, and versions at the end', async () => {
    const layout = fixture.debugElement.children[0].componentInstance as HxWebLayout;
    fixture.detectChanges();
    const ref = fixture.debugElement.children[0];
    expect(ref.componentInstance).toBe(layout);
    host.brand.set('Orders');
    host.environment.set('staging');
    host.tone.set('staging');
    host.versions.set([{ label: 'API', value: '3.0.1' }]);
    await render();
    const start = fixture.nativeElement.querySelector('.hx-status-start') as HTMLElement;
    expect(Array.from(start.children, (child) => child.textContent?.trim())).toEqual([
      'Orders',
      'Staging',
      'Plain note',
    ]);
    expect(start.querySelector('hx-environment-badge')).not.toBeNull();
    expect(end().querySelector('hx-status-version')?.textContent).toContain('API: 3.0.1');
    expect(fixture.nativeElement.querySelector('hx-status-bar').classList).toContain(
      'hx-status-bar-staging',
    );
  });

  it('renders a string statusBarNote', async () => {
    await render();
    expect(note().textContent?.trim()).toBe('Plain note');
  });

  it('renders a TemplateRef statusBarNote', async () => {
    host.useTemplate.set(true);
    await render();
    expect(note().querySelector('a')?.getAttribute('href')).toBe('/docs');
  });

  it('switches the note between string and TemplateRef at runtime', async () => {
    await render();
    host.useTemplate.set(true);
    await render();
    expect(note().querySelector('a')).not.toBeNull();
    host.useTemplate.set(false);
    await render();
    expect(note().querySelector('a')).toBeNull();
    expect(note().textContent?.trim()).toBe('Plain note');
  });
});

describe('HxWebLayout topbar forwarding', () => {
  let fixture: ComponentFixture<LayoutHostComponent>;

  const centerSearch = (): HTMLElement | null =>
    fixture.nativeElement.querySelector('.layout-topbar-center hx-search-action');

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LayoutHostComponent],
      providers: [provideRouter([])],
    })
      .overrideComponent(HxWebLayout, {
        // Real topbar; nav-rail and router-outlet stay unknown (their CSS chokes jsdom).
        set: { imports: [HxTopbar], schemas: [NO_ERRORS_SCHEMA] },
      })
      .compileComponents();
    fixture = TestBed.createComponent(LayoutHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renders the default toolbar when topbarActions is not set', () => {
    expect(centerSearch()).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('.layout-topbar-end hx-dark-mode-action'),
    ).toBeTruthy();
  });

  it('no longer projects [helixTopbarEnd] content', () => {
    expect(fixture.nativeElement.querySelector('[helixTopbarEnd]')).toBeNull();
  });

  it('forwards the typed search text as the search output', async () => {
    const texts: string[] = [];
    fixture.debugElement.children[0].componentInstance.search.subscribe((t: string) =>
      texts.push(t),
    );
    const input = centerSearch()?.querySelector('input') as HTMLInputElement;
    input.value = 'abc';
    input.dispatchEvent(new Event('input'));
    expect(texts).toEqual(['abc']);
  });
});

describe('HxWebLayout inset frame', () => {
  let fixture: ComponentFixture<LayoutHostComponent>;

  const wrapper = (): HTMLElement => fixture.nativeElement.querySelector('.layout-wrapper');

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LayoutHostComponent],
      providers: [provideRouter([])],
    })
      .overrideComponent(HxWebLayout, {
        set: { imports: [NgClass, HxStatusBar], schemas: [NO_ERRORS_SCHEMA] },
      })
      .compileComponents();
    fixture = TestBed.createComponent(LayoutHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renders the content panel as the only child of the main container', () => {
    const container = wrapper().querySelector(':scope > .layout-main-container');
    expect(container?.children.length).toBe(1);
    expect(container?.firstElementChild?.classList.contains('layout-panel')).toBe(true);
  });

  it('puts the page header first in the panel, above the scrolling .layout-main', () => {
    const panel = wrapper().querySelector('.layout-panel') as HTMLElement;
    expect(panel.children[0].tagName.toLowerCase()).toBe('hx-topbar');
    expect(panel.children[1].classList.contains('layout-main')).toBe(true);
  });

  it('does not render the page header as a child of the frame', () => {
    expect(wrapper().querySelector(':scope > hx-topbar')).toBeNull();
  });

  it('keeps the nav rail, content panel and status bar as siblings on the frame', () => {
    const tags = Array.from(wrapper().children).map(
      (el) => el.tagName.toLowerCase() + (el.className ? `.${el.className}` : ''),
    );
    expect(tags).toContain('hx-nav-rail');
    expect(tags).toContain('div.layout-main-container');
    expect(tags).toContain('hx-status-bar.hx-status-bar');
  });

  it('adds no classic-layout class', () => {
    expect(wrapper().className).not.toContain('classic');
  });

  it('puts the static state class on the frame by default', () => {
    expect(wrapper().classList.contains('layout-static')).toBe(true);
    expect(wrapper().classList.contains('layout-overlay')).toBe(false);
  });

  describe('content panel', () => {
    const panel = (): HTMLElement => fixture.nativeElement.querySelector('.layout-main');
    const openMobileMenu = (): void => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 500,
      });
      TestBed.inject(HxNavigationState).onMenuToggle();
    };

    afterEach(() => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
    });

    it('keeps the page header, with the menu toggle, outside the inert region', () => {
      openMobileMenu();
      fixture.detectChanges();
      const header = fixture.nativeElement.querySelector('hx-topbar') as HTMLElement;
      expect(panel().contains(header)).toBe(false);
      expect(header.closest('[inert]')).toBeNull();
    });

    it('is not inert while the mobile menu is closed', () => {
      expect(panel().hasAttribute('inert')).toBe(false);
    });

    it('becomes inert while the mobile overlay menu is open', async () => {
      openMobileMenu();
      fixture.detectChanges();
      expect(panel().hasAttribute('inert')).toBe(true);
    });

    it('does not block scrolling on the document body', async () => {
      openMobileMenu();
      fixture.detectChanges();
      expect(document.body.classList.contains('blocked-scroll')).toBe(false);
    });

    it('resets its scroll offset to the top after navigation', async () => {
      const router = TestBed.inject(Router);
      router.resetConfig([
        { path: 'a', children: [] },
        { path: 'b', children: [] },
      ]);
      await router.navigateByUrl('/a');
      panel().scrollTop = 120;
      await router.navigateByUrl('/b');
      expect(panel().scrollTop).toBe(0);
    });

    it('keeps its offset when the navigation targets a fragment', async () => {
      const router = TestBed.inject(Router);
      router.resetConfig([{ path: 'a', children: [] }]);
      await router.navigateByUrl('/a');
      panel().scrollTop = 120;
      await router.navigateByUrl('/a#section');
      expect(panel().scrollTop).toBe(120);
    });
  });
});

// A policy that forbids inline styles blocks style attributes and style elements written by the layout.
describe('HxWebLayout under a content security policy without inline styles', () => {
  it('renders navigation, top bar with every action and status bar without a style attribute', async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HxWebLayout],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(HxWebLayout);
    fixture.componentRef.setInput('menu', [{ label: 'Home', path: 'home', routerLink: ['/home'] }]);
    fixture.componentRef.setInput('alerts', [{ id: '1', label: 'Down', severity: 'error' }]);
    fixture.componentRef.setInput('statusBarEnvironment', 'staging');
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('hx-dark-mode-action button')).not.toBeNull();
    expect(root.querySelector('hx-alert-action')).not.toBeNull();
    expect(Array.from(root.querySelectorAll('[style]'), (el) => el.outerHTML)).toEqual([]);
    expect(root.hasAttribute('style')).toBe(false);
  });
});

describe('HxWebLayout without an icon font', () => {
  it('draws its own icons as inline SVG, the home step and the configurator included', async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HxWebLayout],
      providers: [
        provideRouter([
          {
            path: 'a',
            data: { breadcrumb: 'A' },
            children: [{ path: 'b', data: { breadcrumb: 'B' }, children: [] }],
          },
        ]),
      ],
    }).compileComponents();
    await TestBed.inject(Router).navigateByUrl('/a/b');
    const fixture = TestBed.createComponent(HxWebLayout);
    fixture.componentRef.setInput('menu', [{ label: 'Home', path: 'home', routerLink: ['/home'] }]);
    fixture.componentRef.setInput('alerts', [{ id: '1', label: 'Down', severity: 'error' }]);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect([...root.querySelectorAll('[class~="pi"], [class*="pi-"]')]).toEqual([]);
    expect(root.querySelector('hx-configurator-action hx-configurator')).not.toBeNull();
    const icons = [...root.querySelectorAll('hx-web-icon')];
    expect(icons.length).toBeGreaterThan(5);
    expect(icons.filter((icon) => !icon.querySelector('svg'))).toEqual([]);
  });
});
