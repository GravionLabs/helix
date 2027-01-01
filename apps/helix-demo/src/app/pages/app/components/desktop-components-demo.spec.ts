import { TestBed } from '@angular/core/testing';
import { HELIX_DESKTOP_VERSION } from '@gravionlabs/helix-app';
import { DesktopComponentsDemo } from './desktop-components-demo';

describe('DesktopComponentsDemo', () => {
  it('lists the package with its version', () => {
    const fixture = TestBed.createComponent(DesktopComponentsDemo);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('@gravionlabs/helix-app');
    expect(text).toContain(HELIX_DESKTOP_VERSION);
  });

  it('shows the bar of a web app and changes its tone', () => {
    const fixture = TestBed.createComponent(DesktopComponentsDemo);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const bar = root.querySelector('#web-status-bar hx-status-bar') as HTMLElement;
    for (const part of [
      'Orders',
      'Staging',
      'Data is reset every night',
      'UI: 2.1.0',
      'API: 3.0.1',
    ]) {
      expect(bar.textContent).toContain(part);
    }
    expect(bar.classList).toContain('hx-status-bar-staging');
    const danger = [...root.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'danger',
    );
    danger?.click();
    fixture.detectChanges();
    expect(bar.classList).toContain('hx-status-bar-danger');
    expect(bar.classList).not.toContain('hx-status-bar-staging');
  });

  it('shows the mobile shell at phone width', () => {
    const fixture = TestBed.createComponent(DesktopComponentsDemo);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('hx-mobile-shell .hx-bottom-bar')).not.toBeNull();
    expect(root.querySelectorAll('hx-mobile-shell .hx-bottom-bar-item').length).toBe(3);
  });

  it('shows the grouped list and reports the tapped row', () => {
    const fixture = TestBed.createComponent(DesktopComponentsDemo);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const rows = root.querySelectorAll<HTMLButtonElement>(
      '.grouped-list-demo hx-grouped-list .hx-grouped-row',
    );
    expect(rows.length).toBe(4);
    rows[0].click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Last tapped: Profile');
  });

  it('shows the large title and counts an edge swipe back on the phone', () => {
    const fixture = TestBed.createComponent(DesktopComponentsDemo);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const phone = root.querySelector('hx-mobile-shell') as HTMLElement;
    expect(phone.querySelector('.hx-mobile-shell-large-title')?.textContent).toBe('Helix');
    phone.getBoundingClientRect = () => ({ left: 0, width: 375 }) as DOMRect;
    for (const [type, clientX] of [
      ['pointerdown', 5],
      ['pointerup', 300],
    ] as const) {
      phone.dispatchEvent(
        Object.assign(new Event(type), { clientX, clientY: 0, pointerId: 1, pointerType: 'touch' }),
      );
    }
    fixture.detectChanges();
    expect(root.textContent).toContain('Edge swipes back: 1');
  });

  function setup() {
    const fixture = TestBed.createComponent(DesktopComponentsDemo);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const phone = root.querySelector('hx-mobile-shell') as HTMLElement;
    const desktop = root.querySelector('hx-app-shell') as HTMLElement;
    const click = (el: Element | null): void => {
      (el as HTMLElement).click();
      fixture.detectChanges();
    };
    return { fixture, root, phone, desktop, click };
  }

  const text = (el: Element): string => el.textContent?.replace(/\s+/g, ' ') ?? '';

  it('shows the three bar views in barOrder and the others in the drawer without the desktop-only one', async () => {
    const { fixture, phone } = setup();
    const bar = [...phone.querySelectorAll('.hx-bottom-bar-item')].map((e) => text(e).trim());
    expect(bar).toEqual(['Search', 'Notes', 'Files']);
    (phone.querySelector('.hx-mobile-shell-menu') as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const drawer = [...document.querySelectorAll('.hx-mobile-shell-drawer-item')].map((e) =>
      text(e).trim(),
    );
    expect(drawer).toEqual(['Settings']);
    const pane = document.querySelector('.hx-mobile-shell-drawer') as HTMLElement;
    expect(pane.style.width).toBe('18rem');
    expect(pane.querySelectorAll('hx-grouped-list .hx-grouped-row').length).toBe(3);
  });

  it('renders the mobile content of a view on the phone and the shared content on the desktop', () => {
    const { phone, desktop, click } = setup();
    click(desktop.querySelector('hx-activity-bar [data-id="search"]'));
    expect(text(desktop)).toContain('Search on the desktop');
    click(
      [...phone.querySelectorAll('.hx-bottom-bar-item')].find((e) => text(e).includes('Search')) ??
        null,
    );
    expect(text(phone)).toContain('Search on the phone');
  });

  it('shows the lazy view after it was chosen', async () => {
    const { fixture, phone, click } = setup();
    expect(text(phone)).not.toContain('Notes (loaded');
    click(
      [...phone.querySelectorAll('.hx-bottom-bar-item')].find((e) => text(e).includes('Notes')) ??
        null,
    );
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text(phone)).toContain('Notes (loaded on first use)');
    });
  });

  it('opens, switches and closes the right panel from the right activity bar', () => {
    const { desktop, click } = setup();
    const panel = (): HTMLElement => desktop.querySelector('.hx-app-shell-panel') as HTMLElement;
    const item = (id: string): Element | null =>
      desktop.querySelector(`.hx-activity-bar-end [data-id="${id}"]`);
    click(item('changes'));
    expect(text(panel())).toContain('Panel: changes');
    expect(item('changes')?.getAttribute('aria-pressed')).toBe('true');
    click(item('changes'));
    expect(panel().hidden).toBe(true);
    expect(item('changes')?.getAttribute('aria-pressed')).toBe('false');
    click(item('checks'));
    expect(panel().hidden).toBe(false);
    expect(text(panel())).toContain('Panel: checks');
  });

  it('the button shows the desktop-only view on the desktop and changes nothing on the phone', () => {
    const { root, desktop, phone, click } = setup();
    click(root.querySelector('#show-desktop-only'));
    expect(text(desktop)).toContain('Terminal (desktop only)');
    const before = text(phone);
    click(root.querySelector('#show-desktop-only-mobile'));
    expect(text(phone)).toBe(before);
    expect(text(phone)).not.toContain('Terminal (desktop only)');
  });
});
