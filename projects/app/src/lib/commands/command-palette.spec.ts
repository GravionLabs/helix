import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxCommandPalette } from './command-palette';
import { type HxCommand, HxCommandRegistry } from './command-registry';
import { HxPaletteRegistry } from './palette-registry';

@Component({
  imports: [HxCommandPalette],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<button id="opener">open</button><hx-command-palette />',
})
class Host {}

function command(id: string, extra: Partial<HxCommand> = {}): HxCommand {
  return { id, title: id, run: vi.fn<() => unknown>(), ...extra };
}

describe('HxCommandPalette', () => {
  let fixture: ComponentFixture<Host>;
  let commands: HxCommandRegistry;
  let palette: HxPaletteRegistry;

  const flush = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const field = () => document.querySelector<HTMLInputElement>('hx-quick-pick input');
  const labels = () =>
    [...document.querySelectorAll('hx-quick-pick [role="option"]')].map((e) =>
      e.textContent?.trim(),
    );
  const headings = () =>
    [...document.querySelectorAll('hx-quick-pick [role="group"]')].map((e) =>
      document.getElementById(e.getAttribute('aria-labelledby') ?? '')?.textContent?.trim(),
    );
  const press = (key: string) =>
    field()?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  beforeEach(async () => {
    // jsdom has no layout, so the CDK would find nothing visible to focus
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    fixture = TestBed.createComponent(Host);
    commands = TestBed.inject(HxCommandRegistry);
    palette = TestBed.inject(HxPaletteRegistry);
    await flush();
  });

  afterEach(() => {
    palette.close();
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('shows nothing while closed', () => {
    expect(field()).toBeNull();
  });

  it('runs the command on Enter after closing the palette', async () => {
    let openWhenRun: boolean | undefined;
    commands.register(command('a', { run: () => (openWhenRun = palette.isOpen()) }));
    palette.open();
    await flush();
    press('Enter');
    await flush();

    expect(openWhenRun).toBe(false);
    expect(palette.isOpen()).toBe(false);
    expect(field()).toBeNull();
  });

  it('runs the command on a click', async () => {
    const run = vi.fn<() => unknown>();
    commands.register(command('a', { run }));
    palette.open();
    await flush();
    document.querySelector<HTMLElement>('hx-quick-pick [role="option"]')?.click();
    await flush();

    expect(run).toHaveBeenCalledOnce();
    expect(palette.isOpen()).toBe(false);
  });

  it('lists a command again after its condition becomes true and the palette is opened again', async () => {
    let allowed = false;
    commands.register(command('a', { enabled: () => allowed }));
    palette.open();
    await flush();
    expect(labels()).toEqual([]);

    palette.close();
    await flush();
    allowed = true;
    palette.open();
    await flush();

    expect(labels()).toEqual(['a']);
  });

  it('follows a signal condition', async () => {
    const on = signal(false);
    commands.register(command('a', { enabled: on }));
    palette.open();
    await flush();
    expect(labels()).toEqual([]);
    on.set(true);
    await flush();
    expect(labels()).toEqual(['a']);
  });

  it('narrows the list with the match highlighted', async () => {
    commands.register(command('open-file', { title: 'Open file' }));
    commands.register(command('close-tab', { title: 'Close tab' }));
    palette.open('opf');
    await flush();

    expect(labels()).toEqual(['Open file']);
    expect(document.querySelector('hx-quick-pick mark')).not.toBeNull();
  });

  it('puts ungrouped commands first, then groups in the order of first registration', async () => {
    commands.register(command('a', { group: 'View' }));
    commands.register(command('b', { group: 'File' }));
    commands.register(command('c'));
    commands.register(command('d', { group: 'View' }));
    palette.open();
    await flush();

    expect(labels()).toEqual(['c', 'a', 'd', 'b']);
    expect(headings()).toEqual(['View', 'File']);
  });

  it('focuses the empty field on open and starts with the given text', async () => {
    commands.register(command('release'));
    palette.open();
    await flush();
    expect(document.activeElement).toBe(field());
    expect(field()?.value).toBe('');

    palette.close();
    await flush();
    palette.open('rel');
    await flush();
    expect(field()?.value).toBe('rel');
  });

  it('closes on Escape, on a mask click and on close(), and returns the focus', async () => {
    const opener = document.getElementById('opener') as HTMLButtonElement;
    for (const close of [
      () => press('Escape'),
      () => document.querySelector<HTMLElement>('.hx-dialog-backdrop')?.click(),
      () => palette.close(),
    ]) {
      opener.focus();
      palette.open();
      await flush();
      expect(field()).not.toBeNull();
      close();
      await flush();
      expect(palette.isOpen()).toBe(false);
      expect(field()).toBeNull();
      expect(document.activeElement).toBe(opener);
    }
  });

  it('toggles', async () => {
    palette.toggle();
    expect(palette.isOpen()).toBe(true);
    palette.toggle();
    expect(palette.isOpen()).toBe(false);
  });

  it('names the dialog and sets the placeholder', async () => {
    palette.open();
    await flush();
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
      'Command palette',
    );
    expect(field()?.placeholder).toBe('Type a command');
  });
});
