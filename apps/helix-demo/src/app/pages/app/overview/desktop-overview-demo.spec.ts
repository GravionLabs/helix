import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HX_STORAGE_BACKEND,
  HxLayoutState,
  hxMemoryStorageBackend,
  provideHxLayoutState,
} from '@gravionlabs/helix-app';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { DesktopOverviewDemo } from './desktop-overview-demo';

describe('DesktopOverviewDemo', () => {
  let fixture: ComponentFixture<DesktopOverviewDemo>;
  let root: HTMLElement;

  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    // the stored layout is read after the first render and applied by an effect
    await TestBed.inject(HxLayoutState).load();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const panes = () => [...root.querySelectorAll<HTMLButtonElement>('button.pane')];
  const pane = (space: string, label: string) =>
    panes().find(
      (b) =>
        b.closest('ul.spaces > li')?.querySelector('.space-name')?.textContent === space &&
        b.textContent?.includes(label),
    )!;
  const tabs = () => [...root.querySelectorAll<HTMLElement>('hx-tab-bar [role="tab"]')];
  const activity = (label: string) =>
    root.querySelector<HTMLButtonElement>(`hx-activity-bar button[aria-label^="${label}"]`)!;

  const layoutBackend = hxMemoryStorageBackend();
  const providers = () => [
    { provide: HX_STORAGE_BACKEND, useValue: layoutBackend },
    provideHxLayoutState({
      key: 'demo-overview-layout',
      defaults: {
        sidebarWidth: 300,
        activeId: 'spaces',
        panelOpen: true,
        panelWidth: 280,
      },
    }),
  ];

  beforeEach(async () => {
    layoutBackend.changeOutside('demo-overview-layout', null);
    TestBed.configureTestingModule({
      providers: [
        ...providers(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(DesktopOverviewDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  it('renders the poimen layout on the desktop shell', () => {
    expect(root.querySelector('hx-app-shell hx-app-toolbar')).not.toBeNull();
    expect(root.querySelector('hx-app-shell hx-activity-bar')).not.toBeNull();
    expect(root.querySelector('hx-app-shell hx-status-bar')?.textContent).toContain('1 waiting');
    expect([...root.querySelectorAll('.space-name')].map((e) => e.textContent)).toEqual([
      'api-gateway',
      'web-app',
      'docs-site',
    ]);
    expect(root.querySelector('.empty')?.textContent).toContain('Pick a pane on the left.');
  });

  it('names the minimum window size and asks to resize to it', () => {
    const note = root.querySelector('.window-size')?.textContent?.replace(/\s+/g, ' ');
    expect(note).toContain('HX_WINDOW_MIN_WIDTH = 720 by HX_WINDOW_MIN_HEIGHT = 480 CSS px');
    expect(note).toContain('Resize the window to 720 px');
  });

  it('shows poimen in the status bar, not herdr', async () => {
    pane('web-app', 'claude').click();
    await render();
    const status = root.querySelector('hx-app-shell hx-status-bar')?.textContent ?? '';
    expect(status).toContain('poimen connected');
    expect(root.textContent?.toLowerCase()).not.toContain('herdr');
  });

  it('previews a pane on click and replaces the preview with the next one', async () => {
    pane('web-app', 'claude').click();
    await render();
    expect(tabs().length).toBe(1);
    expect(root.querySelector('.terminal')?.getAttribute('aria-label')).toBe('web-app / claude');

    pane('api-gateway', 'terminal').click();
    await render();
    expect(tabs().length).toBe(1);
    expect(root.querySelector('.terminal')?.getAttribute('aria-label')).toBe(
      'api-gateway / terminal',
    );
  });

  it('keeps a pinned pane when another one is previewed', async () => {
    pane('web-app', 'claude').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await render();
    pane('docs-site', 'claude').click();
    await render();
    expect(tabs().length).toBe(2);
  });

  it('closes a tab and shows the empty state again', async () => {
    pane('docs-site', 'claude').click();
    await render();
    root.querySelector<HTMLButtonElement>('button[aria-label="Close docs-site / claude"]')!.click();
    await render();
    expect(tabs().length).toBe(0);
    expect(root.querySelector('.empty')).not.toBeNull();
  });

  it('shows the waiting panes from the status bar and keeps them open on a second click', async () => {
    const waiting = () =>
      [...root.querySelectorAll<HTMLButtonElement>('hx-status-bar button')].find((b) =>
        b.textContent?.includes('waiting'),
      )!;
    waiting().click();
    await render();
    expect(root.querySelector('.side-head h3')?.textContent).toBe('Notifications');
    waiting().click();
    await render();
    expect(root.querySelector<HTMLElement>('.hx-app-shell-sidebar')?.hidden).toBe(false);
    expect(root.querySelector('.side-head h3')?.textContent).toBe('Notifications');
  });

  it('switches the sidebar view from the activity bar', async () => {
    activity('Notifications').click();
    await render();
    expect(root.querySelector('.side-head h3')?.textContent).toBe('Notifications');
    expect(root.querySelector('.notifications')?.textContent).toContain('web-app');

    activity('Explorer').click();
    await render();
    expect(root.querySelector('.side-head h3')?.textContent).toBe('Explorer');
  });

  it('opens the settings as a tab instead of a sidebar view', async () => {
    activity('Settings').click();
    await render();
    expect(tabs().map((t) => t.textContent?.trim())).toEqual([expect.stringContaining('Settings')]);
    expect(root.querySelector('.side-head h3')?.textContent).toBe('Spaces');
    expect(root.querySelector('hx-settings-view h1')?.textContent).toContain('Appearance');
  });

  it('keeps the chosen settings page while the tab is closed', async () => {
    const node = (key: string) => root.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
    activity('Settings').click();
    await render();
    node('p:server').querySelector<HTMLElement>('.hx-tree-node-content')!.click();
    await render();
    root.querySelector<HTMLButtonElement>('button[aria-label="Close Settings"]')!.click();
    await render();
    activity('Settings').click();
    await render();
    expect(node('p:server').getAttribute('aria-selected')).toBe('true');
  });

  it('filters the spaces by name, branch or pane', async () => {
    const input = root.querySelector<HTMLInputElement>('input.filter')!;
    input.value = 'login';
    input.dispatchEvent(new Event('input'));
    await render();
    expect([...root.querySelectorAll('.space-name')].map((e) => e.textContent)).toEqual([
      'web-app',
    ]);
  });

  it('toggles the output panel from the toolbar', async () => {
    const output = [...root.querySelectorAll<HTMLButtonElement>('hx-app-toolbar button')].find(
      (b) => b.textContent?.includes('Output'),
    )!;
    output.click();
    await render();
    expect(root.querySelector<HTMLElement>('.hx-app-shell-bottom')?.hidden).toBe(false);
    output.click();
    await render();
    expect(root.querySelector<HTMLElement>('.hx-app-shell-bottom')?.hidden).toBe(true);
  });

  it('toggles the resizable inspector panel from the toolbar', async () => {
    const btn = [...root.querySelectorAll<HTMLButtonElement>('hx-app-toolbar button')].find((b) =>
      b.textContent?.includes('Inspector'),
    )!;
    expect(root.querySelector<HTMLElement>('.hx-app-shell-panel')?.hidden).toBe(false);
    expect(root.querySelector('.hx-app-shell-resizer-panel')).not.toBeNull();
    btn.click();
    await render();
    expect(root.querySelector<HTMLElement>('.hx-app-shell-panel')?.hidden).toBe(true);
    expect(root.querySelector('.hx-app-shell-resizer-panel')).toBeNull();
  });

  it('remembers the layout: the view survives a new fixture', async () => {
    activity('Explorer').click();
    await render();
    await TestBed.inject(HxLayoutState).flush();

    fixture = TestBed.createComponent(DesktopOverviewDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
    expect(root.querySelector('.side-head h3')?.textContent).toBe('Explorer');
  });
});
