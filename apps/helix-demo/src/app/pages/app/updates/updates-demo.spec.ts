import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HX_UPDATE_CURRENT_MS, HxSettingsRegistry, HxUpdateService } from '@gravionlabs/helix-app';
import { provideHighlightOptions } from 'ngx-highlightjs';
import appRoutes from '../app.routes';
import { SAMPLE_CHECK_MS, SAMPLE_STEP_MS } from './sample-update-backend';
import { UpdatesDemo } from './updates-demo';

describe('UpdatesDemo', () => {
  let fixture: ComponentFixture<UpdatesDemo>;
  let root: HTMLElement;

  const pass = async (ms = 0) => {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
  };
  const shown = (selector: string) => root.querySelector(selector)?.textContent?.trim();
  const state = () => shown('.update-state');
  const button = (selector: string) => root.querySelector<HTMLButtonElement>(`button${selector}`)!;
  const click = async (selector: string) => {
    button(selector).click();
    await pass();
  };
  const fail = async (label: string) => {
    [...root.querySelectorAll<HTMLButtonElement>('hx-select-button button')]
      .find((b) => b.textContent?.trim() === label)!
      .click();
    await pass();
  };
  const check = async () => {
    await click('.check');
    await pass(SAMPLE_CHECK_MS);
  };

  beforeEach(async () => {
    localStorage.clear();
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        // the providers of the route, as the demo runs them
        ...appRoutes.find((r) => r.path === 'updates')!.providers!,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(UpdatesDemo);
    root = fixture.nativeElement as HTMLElement;
    await pass();
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('checks, installs with progress and relaunches', async () => {
    expect(state()).toBe('idle');
    expect(button('.install').disabled).toBe(true);

    await click('.check');
    expect(state()).toBe('checking');
    await pass(SAMPLE_CHECK_MS);
    expect(state()).toBe('available: 2.0.0');
    expect(shown('.release-notes')).toContain('command palette');

    await click('.install');
    expect(state()).toBe('installing');
    await pass(SAMPLE_STEP_MS);
    expect(state()).toBe('installing: 20%');
    await pass(SAMPLE_STEP_MS * 4);
    expect(state()).toBe('installing: 100%');
    expect(shown('.relaunch-note')).toBeUndefined();

    await pass(SAMPLE_CHECK_MS);
    expect(shown('.relaunch-note')).toContain('Relaunched');
  });

  it('shows current while nothing newer is published, then idle again', async () => {
    const published = root.querySelector<HTMLInputElement>('input[hx-switch]')!;
    published.click();
    await check();
    expect(state()).toBe('current');

    await pass(HX_UPDATE_CURRENT_MS);
    expect(state()).toBe('idle');
  });

  it('shows a failed check and recovers with a second one', async () => {
    await fail('Check');
    await check();
    expect(state()).toBe('error (step: check): The sample check failed');

    await fail('None');
    await check();
    expect(state()).toBe('available: 2.0.0');
  });

  it('shows a failed install and recovers with a second check', async () => {
    await fail('Install');
    await check();
    await click('.install');
    await pass(SAMPLE_STEP_MS * 5);
    expect(state()).toBe('error (step: install): The sample install failed');
    expect(button('.install').disabled).toBe(false);

    await check();
    expect(state()).toBe('available: 2.0.0');
  });

  it('shows a failed relaunch and recovers with a second check', async () => {
    await fail('Relaunch');
    await check();
    await click('.install');
    await pass(SAMPLE_STEP_MS * 5 + SAMPLE_CHECK_MS);
    expect(state()).toBe('error (step: relaunch): The sample relaunch failed');
    expect(shown('.relaunch-note')).toBeUndefined();

    await check();
    expect(state()).toBe('available: 2.0.0');
  });

  it('changes HX_UPDATE_AUTO_CHECK with the toggle of the settings page', async () => {
    const toggle = () =>
      root.querySelector<HTMLInputElement>('hx-settings-view input[type="checkbox"]')!;
    expect(root.textContent).toContain('Check for updates on start');
    expect(shown('.auto-check')).toBe('true');

    toggle().click();
    await pass();
    expect(shown('.auto-check')).toBe('false');
  });
});

describe('the route of the updates demo', () => {
  it('keeps its service and settings page out of the rest of the app', () => {
    const app = TestBed.inject(EnvironmentInjector);
    const route = createEnvironmentInjector(
      appRoutes.find((r) => r.path === 'updates')!.providers!,
      app,
    );

    expect(route.get(HxUpdateService)).not.toBe(app.get(HxUpdateService));
    expect(route.get(HxSettingsRegistry).resolve('updates')?.title).toBe('Updates');
    expect(app.get(HxSettingsRegistry).resolve('updates')).toBeUndefined();
    route.destroy();
  });
});
