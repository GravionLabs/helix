import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HX_BOTTOM_BAR_MAX_ITEMS, type HxBottomBarItem } from './bottom-bar';
import { HxMobileShell, type HxMobileShellView } from './mobile-shell';

const item = (id: string, extra: Partial<HxBottomBarItem> = {}): HxBottomBarItem => ({
  id,
  label: id,
  icon: `pi pi-${id}`,
  position: 'top',
  ...extra,
});

@Component({
  imports: [HxMobileShell],
  template: `
    <hx-mobile-shell #shell [items]="items()" [(activeId)]="activeId" [(drawerOpen)]="open" heading="Helix">
      <nav slot="drawer"><button id="pick" type="button" (click)="shell.chooseView('search')">Search</button></nav>
      <p id="content">Content</p>
    </hx-mobile-shell>
  `,
})
class Host {
  readonly items = signal<HxBottomBarItem[]>([
    item('files', { badge: 2 }),
    item('search'),
    item('sync', { kind: 'action', badge: true }),
  ]);
  readonly activeId = signal<string | null>('files');
  readonly open = signal(false);
}

describe('HxMobileShell', () => {
  const setup = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, root, host: fixture.componentInstance, settle };
  };
  const bar = (root: HTMLElement) => [
    ...root.querySelectorAll<HTMLButtonElement>('.hx-bottom-bar-item'),
  ];

  afterEach(() => {
    TestBed.resetTestingModule();
    document.querySelectorAll('.cdk-overlay-container').forEach((e) => {
      e.replaceChildren();
    });
  });

  it('renders content, the bottom bar and no status bar or tooltips', () => {
    const { root } = setup();
    expect(root.querySelector('#content')?.textContent).toBe('Content');
    expect(bar(root).map((b) => b.dataset['id'])).toEqual(['files', 'search', 'sync']);
    expect(root.querySelector('hx-status-bar, .hx-status-bar')).toBeNull();
    expect(root.querySelectorAll('[title]').length).toBe(0);
  });

  it('shows at most five items', () => {
    const { fixture, host, root } = setup();
    host.items.set(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => item(id)));
    fixture.detectChanges();
    expect(bar(root).length).toBe(HX_BOTTOM_BAR_MAX_ITEMS);
  });

  it('marks the active view and sets it on tap; an action leaves it unchanged', () => {
    const { fixture, host, root } = setup();
    const [files, search, sync] = bar(root);
    expect(files?.getAttribute('aria-pressed')).toBe('true');
    expect(sync?.getAttribute('aria-pressed')).toBeNull();
    search?.click();
    fixture.detectChanges();
    expect(host.activeId()).toBe('search');
    expect(bar(root)[1]?.getAttribute('aria-pressed')).toBe('true');
    sync?.click();
    expect(host.activeId()).toBe('search');
  });

  it('renders badges', () => {
    const { root } = setup();
    expect(root.querySelector('[data-id="files"] .hx-bottom-bar-badge')?.textContent).toBe('2');
    expect(root.querySelector('[data-id="sync"] .hx-bottom-bar-badge-dot')).not.toBeNull();
  });

  it('opens the drawer with the menu button', async () => {
    const { host, root, settle } = setup();
    root.querySelector<HTMLButtonElement>('.hx-mobile-shell-menu')?.click();
    await settle();
    expect(host.open()).toBe(true);
    expect(document.querySelector('.hx-mobile-shell-drawer')).not.toBeNull();
    expect(document.querySelector('#pick')).not.toBeNull();
  });

  it('closes the drawer on a tap outside', async () => {
    const { host, settle } = setup();
    host.open.set(true);
    await settle();
    document.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();
    await settle();
    expect(host.open()).toBe(false);
  });

  it('closes the drawer on a swipe toward its edge, not on a swipe the other way', async () => {
    const { host, settle } = setup();
    host.open.set(true);
    await settle();
    const body = document.querySelector('.hx-mobile-shell-drawer-body') as HTMLElement;
    const touch = (type: string, x: number) =>
      body.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true }), { changedTouches: [{ clientX: x }] }),
      );
    touch('touchstart', 100);
    touch('touchend', 160);
    await settle();
    expect(host.open()).toBe(true);
    touch('touchstart', 160);
    touch('touchend', 100);
    await settle();
    expect(host.open()).toBe(false);
  });

  it('closes the drawer after a view was chosen, in the drawer or the bottom bar', async () => {
    const { host, root, settle } = setup();
    host.open.set(true);
    await settle();
    document.querySelector<HTMLButtonElement>('#pick')?.click();
    await settle();
    expect(host.activeId()).toBe('search');
    expect(host.open()).toBe(false);
    host.open.set(true);
    await settle();
    bar(root)[0]?.click();
    await settle();
    expect(host.activeId()).toBe('files');
    expect(host.open()).toBe(false);
  });

  it('projects the start and bottom slots, the bottom slot above the bottom bar', () => {
    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell heading="Helix">
          <button slot="start" id="back" type="button">Back</button>
          <div slot="bottom" id="context">Context</div>
          <p>Content</p>
        </hx-mobile-shell>
      `,
    })
    class SlotsHost {}
    const fixture = TestBed.createComponent(SlotsHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const back = root.querySelector('.hx-mobile-shell-bar > #back');
    expect(back?.previousElementSibling?.classList).toContain('hx-mobile-shell-menu');
    expect(back?.nextElementSibling?.classList).toContain('hx-mobile-shell-title');
    const bottom = root.querySelector('.hx-mobile-shell-bottom');
    expect(bottom?.querySelector('#context')).not.toBeNull();
    expect(bottom?.classList).not.toContain('hx-mobile-shell-bottom-safe');
    expect(bottom?.nextElementSibling?.tagName).toBe('HX-BOTTOM-BAR');
  });

  it('renders the menu button with ☰ and the heading as the title by default', () => {
    const { root } = setup();
    expect(root.querySelector('.hx-mobile-shell-menu')?.textContent?.trim()).toBe('☰');
    expect(root.querySelector('.hx-mobile-shell-title')?.textContent?.trim()).toBe('Helix');
  });

  it('renders no menu button with menuButton false; drawerOpen still opens the drawer', async () => {
    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell [menuButton]="false" [(drawerOpen)]="open">
          <span slot="menu-icon" id="icon">m</span>
          <p slot="drawer" id="nav">Nav</p>
        </hx-mobile-shell>
      `,
    })
    class NoMenuHost {
      readonly open = signal(false);
    }
    const fixture = TestBed.createComponent(NoMenuHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.hx-mobile-shell-menu')).toBeNull();
    expect(root.querySelector('#icon')).toBeNull();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.hx-mobile-shell-drawer #nav')).not.toBeNull();
  });

  it('replaces the menu icon with the menu-icon slot', () => {
    @Component({
      imports: [HxMobileShell],
      template: `<hx-mobile-shell><i slot="menu-icon" id="icon"></i></hx-mobile-shell>`,
    })
    class IconHost {}
    const fixture = TestBed.createComponent(IconHost);
    fixture.detectChanges();
    const menu = (fixture.nativeElement as HTMLElement).querySelector('.hx-mobile-shell-menu');
    expect(menu?.querySelector('[aria-hidden="true"] > #icon')).not.toBeNull();
    expect(menu?.textContent?.trim()).toBe('');
    expect(menu?.getAttribute('aria-label')).toBe('Menu');
  });

  it('replaces the heading with the title slot', () => {
    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell heading="Helix"><span slot="title" id="title">Settings</span></hx-mobile-shell>
      `,
    })
    class TitleHost {}
    const fixture = TestBed.createComponent(TitleHost);
    fixture.detectChanges();
    const title = (fixture.nativeElement as HTMLElement).querySelector('.hx-mobile-shell-title');
    expect(title?.querySelector('#title')).not.toBeNull();
    expect(title?.textContent?.trim()).toBe('Settings');
  });

  describe('without a bottom bar', () => {
    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell
          [bottomBar]="false"
          [views]="views"
          platform="ios"
          [(drawerOpen)]="open"
        >
          @if (context()) {
            <div slot="bottom" id="context">Context</div>
          }
        </hx-mobile-shell>
      `,
    })
    class NoBarHost {
      readonly views: HxMobileShellView[] = [
        { id: 'a', label: 'a', icon: 'pi pi-a', placement: 'sidebar', position: 'top' },
        {
          id: 'b',
          label: 'b',
          icon: 'pi pi-b',
          placement: 'sidebar',
          position: 'top',
          mobilePlacement: 'bar',
        },
      ];
      readonly context = signal(false);
      readonly open = signal(true);
    }

    const setupNoBar = async () => {
      const fixture = TestBed.createComponent(NoBarHost);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      return { fixture, root: fixture.nativeElement as HTMLElement };
    };

    it('renders no bottom bar and leaves the empty bottom slot without nodes', async () => {
      const { root } = await setupNoBar();
      expect(root.querySelector('hx-bottom-bar')).toBeNull();
      expect(root.querySelector('.hx-mobile-shell-bottom')?.matches(':empty')).toBe(true);
    });

    it('keeps the bottom slot above the safe area', async () => {
      const { fixture, root } = await setupNoBar();
      fixture.componentInstance.context.set(true);
      fixture.detectChanges();
      const bottom = root.querySelector('.hx-mobile-shell-bottom');
      expect(bottom?.classList).toContain('hx-mobile-shell-bottom-safe');
      expect(bottom?.querySelector('#context')).not.toBeNull();
    });

    it('lets the content keep the safe area only while the bottom slot is empty', async () => {
      const { fixture, root } = await setupNoBar();
      // The selector of the rule in styles/frame.css.
      const selector = '.hx-mobile-shell-content:has(+ .hx-mobile-shell-bottom-safe:empty)';
      expect(root.querySelector(selector)).not.toBeNull();
      fixture.componentInstance.context.set(true);
      fixture.detectChanges();
      expect(root.querySelector(selector)).toBeNull();
    });

    it('lists the bar views in the drawer too', async () => {
      await setupNoBar();
      const ids = [...document.querySelectorAll<HTMLElement>('.hx-mobile-shell-drawer-item')].map(
        (b) => b.dataset['id'],
      );
      expect(ids).toEqual(['a', 'b']);
    });
  });

  describe('with views', () => {
    const view = (id: string, extra: Partial<HxMobileShellView> = {}): HxMobileShellView => ({
      id,
      label: id,
      icon: `pi pi-${id}`,
      placement: 'sidebar',
      position: 'top',
      ...extra,
    });

    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell
          #shell
          [views]="views()"
          platform="ios"
          [(activeId)]="activeId"
          [(drawerOpen)]="open"
          (selected)="picked.push($event)"
        />
      `,
    })
    class ViewsHost {
      readonly views = signal<HxMobileShellView[]>([
        view('a', { mobilePlacement: 'bar', barOrder: 2 }),
        view('b'),
        view('c', { mobilePlacement: 'bar', barOrder: 0 }),
        view('d', { platforms: ['desktop'] }),
        view('e', { mobilePlacement: 'bar', barOrder: 1 }),
        view('f'),
        view('g', { kind: 'action' }),
      ]);
      readonly activeId = signal<string | null>('c');
      readonly open = signal(true);
      readonly picked: string[] = [];
    }

    const setupViews = async () => {
      const fixture = TestBed.createComponent(ViewsHost);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
      };
      const shell = fixture.debugElement.children[0]?.componentInstance as HxMobileShell;
      return { fixture, host: fixture.componentInstance, shell, settle };
    };
    const drawerItems = () => [
      ...document.querySelectorAll<HTMLButtonElement>('.hx-mobile-shell-drawer-item'),
    ];

    it('puts the bar views in barOrder and the others in the drawer, the platform filtered', async () => {
      const { fixture } = await setupViews();
      expect(bar(fixture.nativeElement).map((b) => b.dataset['id'])).toEqual(['c', 'e', 'a']);
      expect(drawerItems().map((b) => b.dataset['id'])).toEqual(['b', 'f', 'g']);
      expect(
        document.querySelector('.hx-mobile-shell-drawer-list')?.getAttribute('aria-label'),
      ).toBe('Views');
    });

    it('showView ignores a view that does not exist on the platform', async () => {
      const { host, shell } = await setupViews();
      shell.showView('d');
      expect(host.activeId()).toBe('c');
      expect(host.open()).toBe(true);
      shell.showView('b');
      expect(host.activeId()).toBe('b');
      expect(host.open()).toBe(false);
    });

    it('a tap on a drawer entry activates it, closes the drawer and emits selected', async () => {
      const { host, settle } = await setupViews();
      drawerItems()[0]?.click();
      await settle();
      expect(host.activeId()).toBe('b');
      expect(host.open()).toBe(false);
      expect(host.picked).toEqual(['b']);
    });

    it('marks the active drawer entry; an action emits selected and leaves activeId', async () => {
      const { host, settle } = await setupViews();
      host.activeId.set('f');
      await settle();
      expect(drawerItems().map((b) => b.getAttribute('aria-current'))).toEqual([
        null,
        'true',
        null,
      ]);
      drawerItems()[2]?.click();
      await settle();
      expect(host.activeId()).toBe('f');
      expect(host.picked).toEqual(['g']);
    });
  });
});
