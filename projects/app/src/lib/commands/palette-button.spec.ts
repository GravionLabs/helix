import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxPaletteButton } from './palette-button';

@Component({
  imports: [HxPaletteButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<hx-palette-button
    [src]="src()"
    [iconPath]="iconPath()"
    [label]="label()"
    [shortcut]="shortcut()"
    [ariaShortcuts]="ariaShortcuts()"
    (activated)="count.set(count() + 1)"
  />`,
})
class Host {
  readonly src = signal<string | undefined>('app.svg');
  readonly iconPath = signal<string | undefined>(undefined);
  readonly label = signal('Command palette');
  readonly shortcut = signal<readonly string[] | undefined>(undefined);
  readonly ariaShortcuts = signal<string | undefined>(undefined);
  readonly count = signal(0);
}

describe('HxPaletteButton', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const button = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await render();
  });

  it('is a native button named "Command palette" by default', () => {
    expect(button().tagName).toBe('BUTTON');
    expect(button().type).toBe('button');
    expect(button().getAttribute('aria-label')).toBe('Command palette');
  });

  it('takes the accessible name from the input', async () => {
    host.label.set('Befehlspalette');
    await render();

    expect(button().getAttribute('aria-label')).toBe('Befehlspalette');
  });

  it('emits activated once for a click', () => {
    button().click();

    expect(host.count()).toBe(1);
  });

  it('emits activated once for Enter and keeps the native click from emitting again', () => {
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    button().dispatchEvent(event);

    expect(host.count()).toBe(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('does not emit for another key', () => {
    button().dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));

    expect(host.count()).toBe(0);
  });

  it('is reachable by keyboard', () => {
    button().focus();

    expect(document.activeElement).toBe(button());
    expect(button().tabIndex).toBe(0);
  });

  it('shows the image of the app and hides it from screen readers', () => {
    const img = button().querySelector('img');

    expect(img?.getAttribute('src')).toBe('app.svg');
    expect(img?.getAttribute('alt')).toBe('');
    expect(button().querySelector('svg')).toBeNull();
  });

  it('draws the icon path when it has no image', async () => {
    host.src.set(undefined);
    host.iconPath.set('M3 3h18v18H3z');
    await render();

    expect(button().querySelector('img')).toBeNull();
    expect(button().querySelector('svg path')?.getAttribute('d')).toBe('M3 3h18v18H3z');
    expect(button().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('ships no icon of its own', async () => {
    host.src.set(undefined);
    await render();

    expect(button().querySelector('img, svg')).toBeNull();
  });

  it('sets aria-keyshortcuts only when the app gives it', async () => {
    expect(button().hasAttribute('aria-keyshortcuts')).toBe(false);

    host.ariaShortcuts.set('Control+K');
    await render();

    expect(button().getAttribute('aria-keyshortcuts')).toBe('Control+K');
  });

  it('shows the label and the shortcut in the tooltip', async () => {
    host.shortcut.set(['Ctrl', 'K']);
    await render();
    button().dispatchEvent(new Event('mouseenter'));
    await render();

    const tip = document.querySelector('[role="tooltip"]');
    expect(tip?.textContent).toContain('Command palette');
    expect(Array.from(tip?.querySelectorAll('kbd') ?? []).map((k) => k.textContent)).toEqual([
      'Ctrl',
      'K',
    ]);
  });
});
