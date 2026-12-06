import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHxSettings } from '@gravionlabs/helix-app';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { SettingsDemo } from './settings-demo';

describe('SettingsDemo', () => {
  let fixture: ComponentFixture<SettingsDemo>;
  let root: HTMLElement;

  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const button = (part: string) =>
    [...root.querySelectorAll<HTMLButtonElement>('p button')].find((b) =>
      b.textContent?.includes(part),
    )!;
  const text = () => root.textContent ?? '';
  const save = () =>
    [...root.querySelectorAll<HTMLButtonElement>('hx-settings-view button')].find(
      (b) => b.textContent?.trim() === 'Save',
    );

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHxSettings(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(SettingsDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  it('lists the group Workspace with its pages and the shared Appearance page', () => {
    expect(text()).toContain('Workspace');
    expect(text()).toContain('Projects');
    expect(text()).toContain('Editor');
    expect(text()).toContain('Appearance');
  });

  it('shows every item kind of Projects', () => {
    expect(text()).toContain('Open the last project');
    expect(text()).toContain('Default branch');
    expect(text()).toContain('Layout');
    expect(text()).toContain('Project folder');
    expect(text()).toContain('Rebuild the index');
    expect(text()).toContain('Open tabs');
    expect(root.querySelector('.status-badge')?.textContent).toContain('Idle');
  });

  it('enables Save of the form only after a change, and saves it', async () => {
    fixture.componentInstance['page'].set('editor');
    await render();
    expect(save()?.disabled).toBe(true);

    const tab = root.querySelector<HTMLInputElement>('hx-settings-view input[role="spinbutton"]')!;
    tab.value = '4';
    tab.dispatchEvent(new Event('input', { bubbles: true }));
    tab.dispatchEvent(new Event('change', { bubbles: true }));
    await render();
    expect(save()?.disabled).toBe(false);

    save()!.click();
    await render();
    expect(save()?.disabled).toBe(true);
  });

  it('lists the demo commands on the page Keyboard shortcuts', async () => {
    fixture.componentInstance['page'].set('keyboard-shortcuts');
    await render();

    expect(text()).toContain('Open file');
    expect(text()).toContain('Save file');
    expect(text()).toContain('Show the command palette');
    expect(root.querySelectorAll('hx-shortcut-recorder').length).toBe(3);
  });

  it('opens Editor from the deep link', async () => {
    button('deep link').click();
    await render();
    expect(fixture.componentInstance['page']()).toBe('editor');
    expect(text()).toContain('Editor form');
  });

  it('opens Projects for the retired id', async () => {
    button('retired id').click();
    await render();
    expect(text()).toContain('Open the last project');
  });
});
