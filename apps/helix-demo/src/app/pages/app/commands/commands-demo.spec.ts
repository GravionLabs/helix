import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxPaletteRegistry, HxShortcutRegistry, provideHxShortcuts } from '@gravionlabs/helix-app';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { CommandsDemo } from './commands-demo';
import { PEOPLE, PEOPLE_DELAY } from './commands-demo-data';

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
  const text = (selector: string) => root.querySelector(selector)?.textContent?.trim();
  const flip = async (id: string, checked: boolean) => {
    const toggle = root.querySelector<HTMLInputElement>(`#switch-${id}`)!;
    toggle.checked = checked;
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
    await render();
  };
  const openWith = async (selector: string) => {
    root.querySelector<HTMLButtonElement>(selector)!.click();
    await render();
  };
  const type = async (query: string) => {
    TestBed.inject(HxPaletteRegistry).setQuery(query);
    await render();
  };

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
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('runs a command through the palette and shows its title', async () => {
    await openWith('.open-palette');
    expect(TestBed.inject(HxPaletteRegistry).isOpen()).toBe(true);

    row('Save file')!.click();
    await render();
    expect(root.querySelector('.last-run')?.textContent).toContain('Save file');
    expect(root.querySelector('.recent')?.textContent).toContain('demo.save');
  });

  it('hides the conditional command while the switch is off', async () => {
    await flip('canPublish', false);

    TestBed.inject(HxPaletteRegistry).open();
    await render();
    expect(row('Save file')).toBeDefined();
    expect(row('Publish')).toBeUndefined();
  });

  it('adds the 40 commands of the switch "Many commands" to the palette', async () => {
    TestBed.inject(HxPaletteRegistry).open();
    await render();
    expect(row('Open recent file 1')).toBeUndefined();

    await flip('many', true);
    expect(rows().filter((r) => r.textContent?.includes('Open recent file')).length).toBe(40);
  });

  it('lists the headings for the prefix #', async () => {
    TestBed.inject(HxPaletteRegistry).open('#');
    await render();
    expect(row('Installation')).toBeDefined();
    expect(row('Save file')).toBeUndefined();
  });

  it('lists three groups of commands with icon, detail and shortcut', () => {
    const groups = [...root.querySelectorAll('.group h4')].map((h) => h.textContent?.trim());
    expect(groups).toEqual(['File', 'Release', 'View']);
    const commands = [...root.querySelectorAll('.group li')];
    expect(commands).toHaveLength(10);
    for (const command of commands) {
      expect(command.querySelector('button i.pi')).not.toBeNull();
      expect(command.querySelector('hx-kbd kbd')).not.toBeNull();
      expect(command.querySelector('.detail')?.textContent?.trim()).toBeTruthy();
    }
  });

  it('shows the reason of a disabled command until its switch is on', async () => {
    const button = () => root.querySelector<HTMLButtonElement>('#demo\\.rollback')!;
    const detail = () => text('[data-command="demo.rollback"] .detail');
    expect(button().disabled).toBe(true);
    expect(detail()).toBe('Disabled: Needs an earlier release');

    await flip('released', true);
    expect(button().disabled).toBe(false);
    expect(detail()).toBe('Needs an earlier release');
    button().click();
    await render();
    expect(text('.last-run')).toBe('Roll back');
  });

  it('runs a heading of the mode #', async () => {
    await openWith('.open-headings');
    row('Installation')!.click();
    await render();
    expect(text('.last-heading')).toBe('Installation');
    expect(text('.recent')).toBe('none');
  });

  it('shows the hints of the mode # and runs a heading with Mod for a new tab', async () => {
    await openWith('.open-headings');
    const labels = [...document.querySelectorAll('.hx-command-palette-hint-label')];
    expect(labels.map((label) => label.textContent?.trim())).toEqual([
      'go to the heading',
      'open in a new tab',
    ]);

    row('Installation')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, ctrlKey: true, metaKey: false }),
    );
    await render();
    expect(text('.last-heading')).toBe('Installation (new tab)');
  });

  it('loads the people of the mode @ after a delay and says when none matches', async () => {
    vi.useFakeTimers();
    const tick = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    };
    root.querySelector<HTMLButtonElement>('.open-people')!.click();
    await tick(0);
    expect(rows()).toHaveLength(0);
    expect(document.querySelector('hx-quick-pick')?.textContent).toContain('Loading people');

    await tick(PEOPLE_DELAY);
    expect(rows()).toHaveLength(PEOPLE.length);

    TestBed.inject(HxPaletteRegistry).setQuery('@zzz');
    await tick(0);
    expect(document.querySelector('hx-quick-pick')?.textContent).toContain('No person found');

    TestBed.inject(HxPaletteRegistry).setQuery('@grace');
    await tick(0);
    row('Hopper')!.click();
    await tick(0);
    expect(text('.last-person')).toBe('Grace Hopper');
  });

  it('keeps the order of the mode ? and runs its entry', async () => {
    await openWith('.open-help');
    // "arrow" is only in a detail; "palette" in a label comes before the ones in details
    await type('?arrow');
    expect(rows()).toHaveLength(1);
    await type('?c');
    expect(rows()[0].textContent).toContain('Search commands');
    row('Close the palette')!.click();
    await render();
    expect(text('.last-help')).toBe('Close the palette');
  });

  it('lists the mode hints and the sample of the prefix option', () => {
    const hints = [...root.querySelectorAll('.hints li')].map((li) => li.textContent?.trim());
    expect(hints).toEqual(['# headings', '@ people', '? help']);
    expect(text('.sample')).toContain("provideHxCommandPalette({ commandPrefix: '>' })");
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
