import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxPaletteRegistry, HxShortcutRegistry, provideHxShortcuts } from '@gravionlabs/helix-app';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { CommandsDemo } from './commands-demo';

describe('CommandsDemo', () => {
  let fixture: ComponentFixture<CommandsDemo>;
  let root: HTMLElement;

  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const rows = () => [...document.querySelectorAll<HTMLElement>('hx-quick-pick [role="option"]')];
  const row = (title: string) => rows().find((r) => r.textContent?.includes(title));

  beforeEach(async () => {
    // jsdom has no layout, so the CDK would find nothing visible to focus
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    TestBed.configureTestingModule({
      providers: [
        provideHxShortcuts(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(CommandsDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  afterEach(() => {
    TestBed.inject(HxPaletteRegistry).close();
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('runs a command through the palette and shows its title', async () => {
    root.querySelector<HTMLButtonElement>('button')!.click();
    await render();
    expect(TestBed.inject(HxPaletteRegistry).isOpen()).toBe(true);

    row('Save file')!.click();
    await render();
    expect(root.querySelector('.last-run')?.textContent).toContain('Save file');
    expect(root.querySelector('.recent')?.textContent).toContain('demo.save');
  });

  it('hides the conditional command while the switch is off', async () => {
    const toggle = root.querySelector<HTMLInputElement>('input[hx-switch]')!;
    toggle.checked = false;
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
    await render();

    TestBed.inject(HxPaletteRegistry).open();
    await render();
    expect(row('Save file')).toBeDefined();
    expect(row('Publish')).toBeUndefined();
  });

  it('lists the headings for the prefix #', async () => {
    TestBed.inject(HxPaletteRegistry).open('#');
    await render();
    expect(row('Installation')).toBeDefined();
    expect(row('Save file')).toBeUndefined();
  });

  it('shows the same caps in the tooltip as in the palette row', async () => {
    document.documentElement.setAttribute('data-platform', 'linux');
    const save = root.querySelector<HTMLElement>('#demo\\.save')!;
    save.dispatchEvent(new Event('mouseenter'));
    save.dispatchEvent(new Event('focus'));
    await render();
    const tip = [...document.querySelectorAll('[role="tooltip"] kbd')].map((k) =>
      k.textContent?.trim(),
    );
    TestBed.inject(HxPaletteRegistry).open();
    await render();
    const rowCaps = [...(row('Save file')?.querySelectorAll('hx-kbd kbd') ?? [])].map((k) =>
      k.textContent?.trim(),
    );
    expect(rowCaps).toEqual(['Ctrl', 'S']);
    expect(tip).toEqual(rowCaps);
    expect(save.getAttribute('aria-keyshortcuts')).toBe(
      TestBed.inject(HxShortcutRegistry).ariaOf('demo.save'),
    );
    document.documentElement.removeAttribute('data-platform');
  });

  it('runs a command on its binding and opens the palette on Mod+Shift+P', async () => {
    document.documentElement.setAttribute('data-platform', 'linux');
    const key = (init: KeyboardEventInit) =>
      document.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
      );
    key({ key: 's', ctrlKey: true });
    await render();
    expect(root.querySelector('.last-run')?.textContent).toContain('Save file');

    key({ key: 'P', ctrlKey: true, shiftKey: true });
    await render();
    expect(TestBed.inject(HxPaletteRegistry).isOpen()).toBe(true);
    document.documentElement.removeAttribute('data-platform');
  });
});
