import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxNavigationState } from '../navigation-state';
import { HxNavRail } from './nav-rail';

describe('HxNavRail', () => {
  let component: HxNavRail;
  let fixture: ComponentFixture<HxNavRail>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HxNavRail],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxNavRail);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a section label for each named group', () => {
    fixture.componentRef.setInput('model', [
      { section: 'Overview', items: [{ label: 'Dashboard', path: '/dashboard' }] },
      { section: 'Workspace', items: [{ label: 'Projects', path: '/projects' }] },
    ]);
    fixture.detectChanges();

    const sections = fixture.nativeElement.querySelectorAll('.helix-nav-rail-section');
    expect(sections.length).toBe(2);
    expect(sections[0].textContent.trim()).toBe('Overview');
    expect(sections[1].textContent.trim()).toBe('Workspace');
  });

  it('should render a helix-nav-rail-item for each item across all groups', () => {
    fixture.componentRef.setInput('model', [
      {
        section: 'Overview',
        items: [
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Analytics', path: '/analytics' },
        ],
      },
    ]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[hx-nav-rail-item]');
    expect(items.length).toBe(2);
  });

  it('should have a collapse toggle button', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.helix-nav-rail-collapse-button');
    expect(button).toBeTruthy();
  });

  it('should toggle the collapsed rail on collapse button click', () => {
    fixture.detectChanges();
    const store = TestBed.inject(HxNavigationState);
    expect(store.isCollapsed()).toBe(false);

    const button = fixture.nativeElement.querySelector('.helix-nav-rail-collapse-button');
    button.click();
    fixture.detectChanges();
    expect(store.isCollapsed()).toBe(true);
  });

  it('should hide section labels when collapsed', () => {
    fixture.componentRef.setInput('model', [
      { section: 'Overview', items: [{ label: 'Dashboard', path: '/dashboard' }] },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.helix-nav-rail-section')).toBeTruthy();

    const store = TestBed.inject(HxNavigationState);
    store.toggleSidebar();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.helix-nav-rail-section')).toBeNull();
  });

  it('renders the appTitle in the brand area', () => {
    fixture.componentRef.setInput('appTitle', 'Acme');
    fixture.detectChanges();

    const brandEl = fixture.nativeElement.querySelector('.helix-nav-rail-brand');
    expect(brandEl?.textContent).toContain('Acme');
  });

  it('renders the Helix mark when brandIcon is not set', () => {
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('.helix-nav-rail-brand hx-mark svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.getAttribute('stroke')).toBe('currentColor');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.querySelectorAll('path')).toHaveLength(3);
  });

  it('replaces the Helix mark with the brandIcon of the app', () => {
    fixture.componentRef.setInput('brandIcon', '/assets/logo.svg');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('hx-mark')).toBeNull();
  });

  it('renders an img tag when brandIcon is a URL', () => {
    fixture.componentRef.setInput('brandIcon', '/assets/logo.svg');
    fixture.detectChanges();
    const img = fixture.nativeElement.querySelector('.helix-nav-rail-brand img');
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('/assets/logo.svg');
  });

  it('renders inline SVG when brandIcon starts with <svg', () => {
    fixture.componentRef.setInput(
      'brandIcon',
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
    );
    fixture.detectChanges();
    expect((component as unknown as { isInlineSvg: () => boolean }).isInlineSvg()).toBe(true);
  });

  describe('collapsed sections', () => {
    it('shows a section with an icon as one entry with a flyout of its items', () => {
      fixture.componentRef.setInput('model', [
        {
          section: 'Components',
          icon: 'pi pi-th-large',
          items: [
            { label: 'Button', path: '/uikit/button' },
            { label: 'Table', path: '/uikit/table' },
          ],
        },
      ]);
      TestBed.inject(HxNavigationState).toggleSidebar();
      fixture.detectChanges();

      const entries = fixture.nativeElement.querySelectorAll(':scope .helix-nav-rail-list > li');
      expect(entries.length).toBe(1);

      const link: HTMLElement = entries[0].querySelector('a');
      link.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      fixture.detectChanges();

      const flyout = fixture.nativeElement.querySelector('.helix-nav-rail-flyout');
      expect(flyout.textContent).toContain('Components');
      expect(flyout.textContent).toContain('Button');
      expect(flyout.textContent).toContain('Table');
    });

    it('lists the items directly when the section has no icon', () => {
      fixture.componentRef.setInput('model', [
        { section: 'Pages', items: [{ label: 'Landing', path: '/landing', icon: 'pi pi-home' }] },
      ]);
      TestBed.inject(HxNavigationState).toggleSidebar();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelectorAll('[hx-nav-rail-item]').length).toBe(1);
      expect(fixture.nativeElement.querySelector('.helix-nav-rail-flyout')).toBeNull();
    });
  });

  describe('filter, groups and shortcut', () => {
    const model = [
      {
        section: 'Overview',
        items: [
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Analytics', path: '/analytics' },
        ],
      },
      { section: 'Workspace', items: [{ label: 'Projects', path: '/projects' }] },
    ];
    const type = (value: string) => {
      const input = fixture.nativeElement.querySelector('.helix-nav-rail-search input');
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };

    beforeEach(() => {
      fixture.componentRef.setInput('model', model);
      fixture.detectChanges();
    });

    it('filters the items by label and drops sections without a match', () => {
      type('proj');
      const items = fixture.nativeElement.querySelectorAll('[hx-nav-rail-item]');
      expect(items.length).toBe(1);
      expect(fixture.nativeElement.querySelectorAll('.helix-nav-rail-section').length).toBe(1);
      type('');
      expect(fixture.nativeElement.querySelectorAll('[hx-nav-rail-item]').length).toBe(3);
    });

    it('collapses a section and remembers it', async () => {
      const section = fixture.nativeElement.querySelector('.helix-nav-rail-section');
      expect(section.getAttribute('aria-expanded')).toBe('true');
      section.click();
      fixture.detectChanges();
      expect(section.getAttribute('aria-expanded')).toBe('false');
      await fixture.whenStable();
      expect(localStorage.getItem('nav-groups')).toBe('{"collapsed":["Overview"]}');
      expect(fixture.nativeElement.querySelector('.helix-nav-rail-list').hidden).toBe(true);
    });

    it('leaves Ctrl+Shift+K and, outside Apple, Meta+K to others', () => {
      for (const init of [{ ctrlKey: true, shiftKey: true }, { metaKey: true }]) {
        const event = new KeyboardEvent('keydown', { key: 'k', cancelable: true, ...init });
        document.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
    });

    it.each([
      ['windows', 'Ctrl K', 'Control+K'],
      ['macos', '⌘ K', 'Meta+K'],
    ])('names its shortcut for %s', (platform, label, aria) => {
      document.documentElement.setAttribute('data-platform', platform);
      const rail = TestBed.createComponent(HxNavRail);
      rail.detectChanges();
      const search = rail.nativeElement.querySelector('.helix-nav-rail-search');
      expect(search.querySelector('kbd').textContent).toBe(label);
      expect(search.querySelector('input').getAttribute('aria-keyshortcuts')).toBe(aria);
      rail.destroy();
      document.documentElement.removeAttribute('data-platform');
    });

    it('focuses the filter on Ctrl+K and expands a collapsed rail', async () => {
      const store = TestBed.inject(HxNavigationState);
      store.toggleSidebar();
      fixture.detectChanges();
      expect(store.isCollapsed()).toBe(true);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      expect(store.isCollapsed()).toBe(false);
      await new Promise((resolve) => setTimeout(resolve));
      expect(document.activeElement).toBe(
        fixture.nativeElement.querySelector('.helix-nav-rail-search input'),
      );
    });
  });

  describe('footer', () => {
    it('keeps the collapse toggle inside the rail panel footer', () => {
      fixture.detectChanges();
      const footer = fixture.nativeElement.querySelector('.helix-nav-rail-footer') as HTMLElement;
      expect(footer.querySelector('.helix-nav-rail-collapse-button')).not.toBeNull();
    });

    it('holds only navigation chrome: no global actions or ellipsis menu', () => {
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(
        el.querySelector(
          'hx-dark-mode-action, hx-configurator-action, hx-alert-action, .helix-nav-rail-actions, .helix-nav-rail-menu-button',
        ),
      ).toBeNull();
    });
  });
});
