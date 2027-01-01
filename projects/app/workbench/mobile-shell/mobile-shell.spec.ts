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

  describe('drawer width', () => {
    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell [drawerWidth]="width()" [(drawerOpen)]="open">
          <p slot="drawer">Nav</p>
        </hx-mobile-shell>
      `,
    })
    class WidthHost {
      readonly width = signal('18rem');
      readonly open = signal(false);
    }

    const pane = () => document.querySelector<HTMLElement>('.hx-mobile-shell-drawer');

    it('is min(20rem, 85vw) by default', async () => {
      const { host, settle } = setup();
      host.open.set(true);
      await settle();
      expect(pane()?.style.width).toBe('min(20rem, 85vw)');
    });

    it('takes the drawerWidth input, read when the drawer opens', async () => {
      const fixture = TestBed.createComponent(WidthHost);
      const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
      };
      fixture.componentInstance.open.set(true);
      await settle();
      expect(pane()?.style.width).toBe('18rem');
      fixture.componentInstance.open.set(false);
      await settle();
      fixture.componentInstance.width.set('100vw');
      fixture.componentInstance.open.set(true);
      await settle();
      expect(pane()?.style.width).toBe('100vw');
    });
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
      // The selector of the rule in styles/workbench.css.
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

  describe('large title', () => {
    class ObserverStub {
      static instances: ObserverStub[] = [];
      readonly observed: Element[] = [];
      disconnected = false;
      constructor(
        private readonly callback: IntersectionObserverCallback,
        readonly options?: IntersectionObserverInit,
      ) {
        ObserverStub.instances.push(this);
      }
      observe(el: Element): void {
        this.observed.push(el);
      }
      disconnect(): void {
        this.disconnected = true;
      }
      emit(isIntersecting: boolean): void {
        this.callback(
          [{ isIntersecting } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
    }

    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell [largeTitle]="large()" [heading]="heading()">
          <p id="content">Content</p>
        </hx-mobile-shell>
      `,
    })
    class LargeHost {
      readonly large = signal(true);
      readonly heading = signal('Files');
    }

    const setupLarge = async () => {
      const fixture = TestBed.createComponent(LargeHost);
      const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
      };
      await settle();
      const root = fixture.nativeElement as HTMLElement;
      const title = () => root.querySelector('.hx-mobile-shell-title') as HTMLElement;
      const large = () => root.querySelector('.hx-mobile-shell-large-title');
      return { host: fixture.componentInstance, root, title, large, settle };
    };

    beforeEach(() => {
      ObserverStub.instances = [];
      vi.stubGlobal('IntersectionObserver', ObserverStub);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('starts the content with the large title and hides the small one', async () => {
      const { root, title, large } = await setupLarge();
      const content = root.querySelector('.hx-mobile-shell-content') as HTMLElement;
      expect(content.firstElementChild).toBe(large());
      expect(large()?.textContent).toBe('Files');
      expect(title().classList).toContain('hx-mobile-shell-title-hidden');
      const observer = ObserverStub.instances.at(-1);
      expect(observer?.observed).toEqual([large()]);
      expect(observer?.options?.root).toBe(content);
    });

    it('shows the small title while the large one is scrolled out', async () => {
      const { title, settle } = await setupLarge();
      const observer = ObserverStub.instances.at(-1);
      observer?.emit(false);
      await settle();
      expect(title().classList).not.toContain('hx-mobile-shell-title-hidden');
      observer?.emit(true);
      await settle();
      expect(title().classList).toContain('hx-mobile-shell-title-hidden');
    });

    it('stops observing and keeps the small title without largeTitle or heading', async () => {
      const { host, title, large, settle } = await setupLarge();
      const observer = ObserverStub.instances.at(-1);
      host.large.set(false);
      await settle();
      expect(large()).toBeNull();
      expect(observer?.disconnected).toBe(true);
      expect(title().className).toBe('hx-mobile-shell-title');
      host.large.set(true);
      host.heading.set('');
      await settle();
      expect(large()).toBeNull();
      expect(title().className).toBe('hx-mobile-shell-title');
    });

    it('keeps the small title visible without an IntersectionObserver', async () => {
      vi.stubGlobal('IntersectionObserver', undefined);
      const { title, large } = await setupLarge();
      expect(large()).not.toBeNull();
      expect(title().classList).not.toContain('hx-mobile-shell-title-hidden');
    });

    it('is off by default', () => {
      const { root } = setup();
      expect(root.querySelector('.hx-mobile-shell-large-title')).toBeNull();
      expect(root.querySelector('.hx-mobile-shell-title')?.className).toBe('hx-mobile-shell-title');
      expect(ObserverStub.instances).toEqual([]);
    });
  });

  describe('edge swipe', () => {
    @Component({
      imports: [HxMobileShell],
      template: `
        <hx-mobile-shell [edgeSwipe]="enabled()" [(drawerOpen)]="open" (back)="backs = backs + 1">
          <p id="content">Content</p>
        </hx-mobile-shell>
      `,
    })
    class SwipeHost {
      readonly enabled = signal(true);
      readonly open = signal(false);
      backs = 0;
    }

    type Point = [x: number, y: number];

    const setupSwipe = () => {
      const fixture = TestBed.createComponent(SwipeHost);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const shell = root.querySelector('hx-mobile-shell') as HTMLElement;
      // A shell of 390 px, 100 px from the left of the window.
      shell.getBoundingClientRect = () => ({ left: 100, width: 390 }) as DOMRect;
      const content = root.querySelector('#content') as HTMLElement;
      const pointer = (type: string, [x, y]: Point, extra: object = {}) =>
        content.dispatchEvent(
          Object.assign(new Event(type, { bubbles: true }), {
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'touch',
            isPrimary: true,
            ...extra,
          }),
        );
      const swipe = (from: Point, ...path: Point[]) => {
        pointer('pointerdown', from);
        for (const point of path) pointer('pointermove', point);
        pointer('pointerup', path.at(-1) ?? from);
      };
      const touchMove = ([x, y]: Point) => {
        const event = Object.assign(new Event('touchmove', { bubbles: true, cancelable: true }), {
          changedTouches: [{ clientX: x, clientY: y }],
        });
        content.dispatchEvent(event);
        return event.defaultPrevented;
      };
      return { fixture, host: fixture.componentInstance, pointer, swipe, touchMove };
    };

    it('emits back once for a swipe from the left edge past a third of the width', () => {
      const { host, swipe, pointer } = setupSwipe();
      swipe([120, 300], [160, 305], [251, 310]);
      pointer('pointerup', [251, 310]);
      expect(host.backs).toBe(1);
      expect(host.open()).toBe(false);
    });

    it('does not emit for a swipe that is too short or starts too far right', () => {
      const { host, swipe } = setupSwipe();
      swipe([110, 300], [240, 300]);
      swipe([121, 300], [400, 300]);
      expect(host.backs).toBe(0);
    });

    it('does not emit for a vertical scroll, also one that turns sideways', () => {
      const { host, swipe } = setupSwipe();
      swipe([110, 300], [115, 600]);
      swipe([110, 300], [112, 340], [400, 340]);
      expect(host.backs).toBe(0);
    });

    it('does not emit after a cancel, a second finger, with a mouse or with the drawer open', () => {
      const { fixture, host, pointer, swipe } = setupSwipe();
      pointer('pointerdown', [110, 300]);
      pointer('pointercancel', [110, 300]);
      pointer('pointerup', [400, 300]);
      pointer('pointerdown', [110, 300]);
      pointer('pointerdown', [200, 300], { pointerId: 2, isPrimary: false });
      pointer('pointerup', [400, 300]);
      pointer('pointerdown', [110, 300], { pointerType: 'mouse' });
      pointer('pointerup', [400, 300]);
      host.open.set(true);
      fixture.detectChanges();
      swipe([110, 300], [400, 300]);
      expect(host.backs).toBe(0);
    });

    it('is off without edgeSwipe', () => {
      const { fixture, host, pointer, swipe, touchMove } = setupSwipe();
      host.enabled.set(false);
      fixture.detectChanges();
      swipe([110, 300], [400, 300]);
      pointer('pointerdown', [110, 300]);
      expect(touchMove([200, 300])).toBe(false);
      expect(host.backs).toBe(0);
    });

    it('keeps the browser from panning sideways, not from scrolling', () => {
      const { pointer, touchMove } = setupSwipe();
      pointer('pointerdown', [110, 300]);
      expect(touchMove([130, 302])).toBe(true);
      pointer('pointerdown', [110, 300]);
      expect(touchMove([112, 330])).toBe(false);
      pointer('pointerdown', [200, 300]);
      expect(touchMove([260, 300])).toBe(false);
    });
  });
});
