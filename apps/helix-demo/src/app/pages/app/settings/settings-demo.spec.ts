import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { createEnvironmentInjector, EnvironmentInjector, inject } from '@angular/core';
import {
  HX_UPDATE_BACKEND,
  hxAppearanceStore,
  hxLocalStorageBackend,
  HxUpdateService,
  provideHxSettings,
  provideHxSettingsStore,
  provideHxUpdateSettings,
} from '@gravionlabs/helix-app';
import { provideHxTheme } from '@gravionlabs/helix-ui';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { DEMO_SETTINGS_OPTIONS, DemoSettings } from '../../../demo-settings';
import appRoutes from '../app.routes';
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
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHxTheme({ dark: false }),
        provideHxSettingsStore({ ...DEMO_SETTINGS_OPTIONS, backend: hxLocalStorageBackend() }),
        provideHxSettings({
          appearance: { store: () => hxAppearanceStore(inject(DemoSettings)) },
        }),
        provideHxUpdateSettings(),
        {
          provide: HX_UPDATE_BACKEND,
          useValue: {
            check: () => Promise.resolve(null),
            install: () => Promise.resolve(),
            relaunch: () => Promise.resolve(),
          },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    await TestBed.inject(DemoSettings).load();
    fixture = TestBed.createComponent(SettingsDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  afterEach(() => localStorage.clear());

  it('lists the group Workspace with its pages and the shared Appearance page', () => {
    expect(text()).toContain('Workspace');
    expect(text()).toContain('Projects');
    expect(text()).toContain('Editor');
    expect(text()).toContain('Appearance');
  });

  it('lists the page Updates under General and shows its items', async () => {
    expect(text()).toContain('Updates');
    fixture.componentInstance['page'].set('updates');
    await render();
    expect(text()).toContain('Check for updates on start');
    expect(text()).toContain('Check now');
    expect(text()).toContain('Install and restart');
  });

  it('gives the update service of the route the fake backend and the toggle', async () => {
    localStorage.setItem('demo-settings-auto-update', 'false');
    const route = appRoutes.find((r) => r.path === 'settings')!;
    const injector = createEnvironmentInjector(
      route.providers!,
      TestBed.inject(EnvironmentInjector),
    );
    const service = injector.get(HxUpdateService);

    await service.start();
    expect(service.state().status).toBe('idle');

    await service.check({ manual: true });
    expect(service.update()?.version).toBe('2.0.0');
    injector.destroy();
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

  it('switches to the narrow mode: the list, a page, and back', async () => {
    const view = () => root.querySelector('hx-settings-view')!;
    root.querySelector<HTMLInputElement>('.narrow-switch')!.click();
    await render();
    expect(view().querySelector('h1')).toBeNull();

    fixture.componentInstance['page'].set('editor');
    await render();
    expect(view().querySelector('h1')?.textContent).toContain('Editor');

    button('Back to the list').click();
    await render();
    expect(view().querySelector('h1')).toBeNull();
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

  it('keeps theme mode and font size across a reload, in localStorage', async () => {
    const settings = TestBed.inject(DemoSettings);
    settings.set('mode', 'dark');
    settings.set('uiFontSize', 18);
    await settings.flush();
    expect(JSON.parse(localStorage.getItem(DEMO_SETTINGS_OPTIONS.key!)!)).toMatchObject({
      mode: 'dark',
      uiFontSize: 18,
    });

    // a reload: a new injector reads the same localStorage
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHxTheme({ dark: false }),
        provideHxSettingsStore({ ...DEMO_SETTINGS_OPTIONS, backend: hxLocalStorageBackend() }),
      ],
    });
    const reloaded = TestBed.inject(DemoSettings);
    await reloaded.load();
    expect([reloaded.value().mode, reloaded.value().uiFontSize]).toEqual(['dark', 18]);
  });
});
