import { Component, signal, type TemplateRef, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { HxMenuItem } from '@gravionlabs/helix-ui';
import { HxNavigationState } from '../navigation-state';
import type { HxAlertItem } from './alert-action';
import { HxTopbar } from './topbar';
import { defineTopbarActions, type HxTopbarActionConfig } from './topbar-model';

type HxTopbarPrivate = {
  effectiveBreadcrumbs: () => HxMenuItem[];
  showBreadcrumbs: () => boolean;
};

describe('HxTopbar', () => {
  let component: HxTopbar;
  let fixture: ComponentFixture<HxTopbar>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HxTopbar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxTopbar);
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
    fixture.detectChanges();
    expect(component.appTitle()).toBe('MY APP');
  });

  it('should have store injected', () => {
    const store = TestBed.inject(HxNavigationState);
    expect(component.store).toBe(store);
  });

  it('shows the page title as a `hx-page-header` with a second level heading', () => {
    fixture.componentRef.setInput('pageTitle', 'Invoices');
    fixture.detectChanges();
    const header = fixture.nativeElement.querySelector('hx-page-header.layout-topbar-title');
    expect(header?.querySelector('h2')?.textContent?.trim()).toBe('Invoices');
  });

  describe('breadcrumbs', () => {
    it('should have default effectiveBreadcrumbs empty', () => {
      const privateComp = component as unknown as HxTopbarPrivate;
      expect(privateComp.effectiveBreadcrumbs()).toEqual([]);
    });

    it('should showBreadcrumbs be false when 0 or 1 items', () => {
      const privateComp = component as unknown as HxTopbarPrivate;
      expect(privateComp.showBreadcrumbs()).toBe(false);
    });

    it('should reflect breadcrumbs input', () => {
      const crumbs = [{ label: 'Home' }, { label: 'Page' }];
      fixture.componentRef.setInput('breadcrumbs', crumbs);
      fixture.detectChanges();
      const privateComp = component as unknown as HxTopbarPrivate;
      expect(privateComp.effectiveBreadcrumbs()).toEqual(crumbs);
    });

    it('should showBreadcrumbs be true with 2+ items', () => {
      fixture.componentRef.setInput('breadcrumbs', [{ label: 'Home' }, { label: 'Page' }]);
      fixture.detectChanges();
      const privateComp = component as unknown as HxTopbarPrivate;
      expect(privateComp.showBreadcrumbs()).toBe(true);
    });
  });

  describe('page title', () => {
    const title = (): HTMLElement | null =>
      fixture.nativeElement.querySelector('.layout-topbar-title');

    it('shows the appTitle on a route without breadcrumbs or title', () => {
      fixture.componentRef.setInput('appTitle', 'MY APP');
      fixture.detectChanges();
      expect(title()?.textContent?.trim()).toBe('MY APP');
    });

    it('shows the pageTitle input in place of the breadcrumbs', () => {
      fixture.componentRef.setInput('pageTitle', 'Reports');
      fixture.detectChanges();
      expect(title()?.textContent?.trim()).toBe('Reports');
      expect(fixture.nativeElement.querySelector('hx-breadcrumb')).toBeNull();
    });

    it('shows the single breadcrumb label as the title', () => {
      fixture.componentRef.setInput('breadcrumbs', [{ label: 'Dashboard' }]);
      fixture.detectChanges();
      expect(title()?.textContent?.trim()).toBe('Dashboard');
    });

    it('shows the breadcrumbs and no title when there is a trail', () => {
      fixture.componentRef.setInput('breadcrumbs', [{ label: 'Home' }, { label: 'Page' }]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('hx-breadcrumb')).toBeTruthy();
      expect(title()).toBeNull();
    });
  });

  describe('menu button', () => {
    const button = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('.layout-menu-button');

    it('is marked mobile-only (hidden above 991px) in static menu mode', () => {
      fixture.detectChanges();
      expect(button().classList.contains('layout-menu-button-mobile-only')).toBe(true);
    });

    it('stays visible on desktop in overlay menu mode', () => {
      TestBed.inject(HxNavigationState).setMenuMode('overlay');
      fixture.detectChanges();
      expect(button().classList.contains('layout-menu-button-mobile-only')).toBe(false);
    });

    it('opens and closes the drawer on mobile', () => {
      const store = TestBed.inject(HxNavigationState);
      const original = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 500,
      });
      fixture.detectChanges();

      button().click();
      expect(store.mobileMenuActive()).toBe(true);
      button().click();
      expect(store.mobileMenuActive()).toBe(false);

      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: original,
      });
    });
  });
});

@Component({
  imports: [HxTopbar],
  template: `
    <ng-template #tplA><button type="button" class="custom-a">A</button></ng-template>
    <ng-template #tplB><button type="button" class="custom-b">B</button></ng-template>
    <hx-topbar [actions]="actions()" [alerts]="alerts()" />
  `,
})
class TopbarActionsHostComponent {
  tplA = viewChild.required<TemplateRef<unknown>>('tplA');
  tplB = viewChild.required<TemplateRef<unknown>>('tplB');
  actions = signal<HxTopbarActionConfig[] | undefined>(undefined);
  alerts = signal<HxAlertItem[]>([]);
}

describe('HxTopbar actions', () => {
  let fixture: ComponentFixture<TopbarActionsHostComponent>;
  let host: TopbarActionsHostComponent;
  let narrowQuery: { matches: boolean; listener?: (e: { matches: boolean }) => void };

  const root = (): HTMLElement => fixture.nativeElement;
  const zone = (name: string): HTMLElement | null => root().querySelector(`.layout-topbar-${name}`);
  const tags = (name: string): string[] =>
    Array.from(
      zone(name)?.querySelectorAll(
        'hx-search-action, hx-dark-mode-action, helix-configurator-action, hx-alert-action',
      ) ?? [],
    ).map((el) => el.tagName.toLowerCase());

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    localStorage.clear();
    narrowQuery = { matches: false };
    vi.stubGlobal(
      'matchMedia',
      vi.fn((media: string) => ({
        get matches() {
          return narrowQuery.matches;
        },
        addEventListener: (_: string, l: (e: { matches: boolean }) => void) => {
          // the theme of the dark mode button watches the color scheme on the same function
          if (media.includes('width')) narrowQuery.listener = l;
        },
        removeEventListener: () => undefined,
      })),
    );
    await TestBed.configureTestingModule({
      imports: [TopbarActionsHostComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(TopbarActionsHostComponent);
    host = fixture.componentInstance;
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renders the default toolbar: search in the center, dark mode at the end', async () => {
    await render();
    expect(zone('center')?.querySelector('hx-search-action')).not.toBeNull();
    expect(tags('end')).toEqual(['hx-dark-mode-action']);
    expect(zone('center')?.querySelector('input.hx-input')).not.toBeNull();
  });

  it('adds alerts to the default toolbar when alert items are given', async () => {
    host.alerts.set([{ id: '1', label: 'Down', severity: 'error' }]);
    await render();
    expect(tags('end')).toEqual(['hx-dark-mode-action', 'hx-alert-action']);
  });

  it('renders no actions and no zones for []', async () => {
    host.actions.set([]);
    await render();
    expect(zone('center')).toBeNull();
    expect(zone('end')).toBeNull();
    expect(root().querySelector('hx-dark-mode-action, hx-search-action')).toBeNull();
  });

  it('defaults position to end and places entries by position', async () => {
    host.actions.set([
      { action: 'darkMode' },
      { action: 'search', position: 'center' },
      { action: 'alerts', position: 'start' },
    ]);
    await render();
    expect(zone('zone-start')?.querySelector('hx-alert-action')).not.toBeNull();
    expect(zone('center')?.querySelector('hx-search-action')).not.toBeNull();
    expect(zone('end')?.querySelector('hx-dark-mode-action')).not.toBeNull();
  });

  it('sorts by order within a position and keeps list order for equal order', async () => {
    host.actions.set([
      { action: 'search', order: 2 },
      { action: 'alerts', order: 1 },
      { action: 'darkMode', order: 1 },
    ]);
    await render();
    expect(tags('end')).toEqual(['hx-alert-action', 'hx-dark-mode-action', 'hx-search-action']);
  });

  it('skips hidden entries', async () => {
    host.actions.set([{ action: 'darkMode', hidden: true }, { action: 'alerts' }]);
    await render();
    expect(tags('end')).toEqual(['hx-alert-action']);
  });

  it('renders a custom template action in its zone', async () => {
    host.actions.set([
      { action: { id: 'a', template: host.tplA() }, position: 'center' },
      { action: { id: 'b', template: host.tplB() } },
    ]);
    await render();
    expect(zone('center')?.querySelector('button.custom-a')).not.toBeNull();
    expect(zone('end')?.querySelector('button.custom-b')).not.toBeNull();
  });

  it('keeps the menu toggle and the title in the start zone regardless of actions', async () => {
    host.actions.set([]);
    await render();
    expect(zone('start')?.querySelector('.layout-menu-button')).not.toBeNull();
    expect(zone('start')?.querySelector('.layout-topbar-title')).not.toBeNull();
  });

  describe('narrow screens', () => {
    it('folds the center actions into the end zone', async () => {
      narrowQuery.matches = true;
      await render();
      expect(zone('center')).toBeNull();
      expect(zone('end')?.querySelector('hx-search-action')).not.toBeNull();
    });

    it('follows the viewport when it crosses the breakpoint', async () => {
      await render();
      expect(zone('center')).not.toBeNull();
      narrowQuery.listener?.({ matches: true });
      await render();
      expect(zone('center')).toBeNull();
      expect(zone('end')?.querySelector('hx-search-action')).not.toBeNull();
    });
  });
});

describe('defineTopbarActions', () => {
  const defaults: HxTopbarActionConfig[] = [
    { action: 'search', position: 'center' },
    { action: 'darkMode', position: 'end', order: 1 },
  ];

  it('changes single fields of the matching entry and keeps the rest', () => {
    const result = defineTopbarActions(defaults, [{ action: 'darkMode', hidden: true }]);
    expect(result).toEqual([
      { action: 'search', position: 'center' },
      { action: 'darkMode', position: 'end', order: 1, hidden: true },
    ]);
  });

  it('appends an override without a match', () => {
    const result = defineTopbarActions(defaults, [{ action: 'alerts', position: 'start' }]);
    expect(result.at(-1)).toEqual({ action: 'alerts', position: 'start' });
    expect(result.length).toBe(3);
  });

  it('matches custom actions by id and does not mutate the defaults', () => {
    const template = {} as TemplateRef<unknown>;
    const base: HxTopbarActionConfig[] = [{ action: { id: 'x', template } }];
    const result = defineTopbarActions(base, [{ action: { id: 'x', template }, order: 5 }]);
    expect(result.length).toBe(1);
    expect(result[0].order).toBe(5);
    expect(base[0].order).toBeUndefined();
  });

  it('returns a copy of the defaults without overrides', () => {
    const result = defineTopbarActions(defaults);
    expect(result).toEqual(defaults);
    expect(result).not.toBe(defaults);
  });
});

describe('HxTopbar home step', () => {
  it('links to / with an inline SVG before the breadcrumb trail', async () => {
    await TestBed.configureTestingModule({
      imports: [HxTopbar],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(HxTopbar);
    fixture.componentRef.setInput('breadcrumbs', [{ label: 'A' }, { label: 'B' }]);
    await fixture.whenStable();
    const home = fixture.nativeElement.querySelector('a.layout-topbar-home') as HTMLAnchorElement;
    expect(home.getAttribute('href')).toBe('/');
    expect(home.getAttribute('aria-label')).toBe('Home');
    expect(home.querySelector('svg')).not.toBeNull();
    expect(home.parentElement?.querySelector('hx-breadcrumb')?.textContent).toContain('B');
  });
});
