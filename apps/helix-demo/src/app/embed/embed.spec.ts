import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HxTheme, provideHxTheme } from '@gravionlabs/helix-ui';
import { appRoutes } from '../app.routes';
import { DEMO_SETTINGS_OPTIONS } from '../demo-settings';
import { Embed } from './embed';
import { followPageTheme } from './follow-page-theme';

async function open(url: string) {
  TestBed.configureTestingModule({
    providers: [provideRouter(appRoutes), provideHxTheme({ dark: false })],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, Embed);
  await harness.fixture.whenStable();
  return harness.routeNativeElement as HTMLElement;
}

describe('the embed route', () => {
  it('shows exactly the chosen example, without the shell', async () => {
    const element = await open('/embed?example=button/basic');

    expect(element.querySelectorAll('app-button-basic')).toHaveLength(1);
    expect(element.querySelector('app-button-basic button.hx-button')).not.toBeNull();
    expect(element.ownerDocument.querySelector('app-shell, .layout-wrapper')).toBeNull();
  });

  it.each([
    ['select/basic', 'app-select-basic', '[role="combobox"]'],
    ['date-picker/basic', 'app-date-picker-basic', 'input#arrival'],
    ['dialog/basic', 'app-dialog-basic', 'button.hx-button'],
    ['data-table/basic', 'app-data-table-basic', 'table caption'],
  ])('shows the example %s as a component of its own', async (name, selector, control) => {
    const element = await open(`/embed?example=${name}`);

    expect(element.querySelectorAll(selector)).toHaveLength(1);
    expect(element.querySelector(`${selector} ${control}`)).not.toBeNull();
  });

  it.each([
    ['/embed?example=button/nope', 'button/nope'],
    ['/embed?example=toString', 'toString'],
    ['/embed', ''],
  ])('shows a short message for %s', async (url, name) => {
    const element = await open(url);

    expect(element.querySelector('app-button-basic')).toBeNull();
    expect(element.textContent).toContain(`There is no example named “${name}”.`);
  });
});

describe('followPageTheme', () => {
  let page: Document;
  const frame = () => ({ parent: { document: page } }) as unknown as Window;
  /** MutationObserver reports in a microtask. */
  const reported = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    localStorage.clear();
    page = document.implementation.createHTMLDocument();
    page.documentElement.setAttribute('data-theme', 'dark');
  });

  it('takes the mode of the page, also when it changes, and stores nothing', async () => {
    const stored = JSON.stringify({ mode: 'light' });
    localStorage.setItem(DEMO_SETTINGS_OPTIONS.key!, stored);
    TestBed.configureTestingModule({ providers: [provideHxTheme({ dark: false })] });
    const theme = TestBed.inject(HxTheme);

    const stop = followPageTheme(frame(), (dark) => theme.setDark(dark));
    TestBed.tick();
    expect(theme.dark()).toBe(true);

    page.documentElement.setAttribute('data-theme', 'light');
    await reported();
    expect(theme.dark()).toBe(false);

    page.documentElement.setAttribute('data-theme', 'dark');
    await reported();
    TestBed.tick();
    expect(theme.dark()).toBe(true);
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(DEMO_SETTINGS_OPTIONS.key!)).toBe(stored);
    stop();
  });

  it('stops following', async () => {
    const seen: boolean[] = [];
    followPageTheme(frame(), (dark) => seen.push(dark))();

    page.documentElement.setAttribute('data-theme', 'light');
    await reported();
    expect(seen).toEqual([true]);
  });

  it('does nothing without a page around it', () => {
    const seen: boolean[] = [];
    const alone = {} as { parent: unknown };
    alone.parent = alone;
    const foreign = {
      get parent(): never {
        throw new Error('cross-origin');
      },
    };

    followPageTheme(alone as unknown as Window, (dark) => seen.push(dark));
    followPageTheme(foreign as unknown as Window, (dark) => seen.push(dark));

    expect(seen).toEqual([]);
  });
});
