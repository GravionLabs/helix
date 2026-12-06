import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxPaletteRegistry } from '@gravionlabs/helix-app';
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
});
