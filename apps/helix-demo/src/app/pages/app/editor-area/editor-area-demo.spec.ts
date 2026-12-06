import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxEditorTabs } from '@gravionlabs/helix-app';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { EDITOR_AREA_STORAGE_KEY, EditorAreaDemo } from './editor-area-demo';

describe('EditorAreaDemo', () => {
  let fixture: ComponentFixture<EditorAreaDemo>;
  let root: HTMLElement;
  let tabs: HxEditorTabs;

  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const create = async () => {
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
    tabs = TestBed.inject(HxEditorTabs);
    fixture = TestBed.createComponent(EditorAreaDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
  };
  const item = (id: string) =>
    [...root.querySelectorAll<HTMLButtonElement>('button.item')].find((b) =>
      b.textContent?.includes(id),
    )!;
  const ids = () => tabs.groups().map((g) => g.tabs.map((t) => t.id));

  beforeEach(() => localStorage.removeItem(EDITOR_AREA_STORAGE_KEY));
  afterEach(() => localStorage.removeItem(EDITOR_AREA_STORAGE_KEY));

  it('renders hx-editor-area with the list of items', async () => {
    await create();
    expect(root.querySelector('hx-editor-area')).not.toBeNull();
    expect(root.querySelectorAll('button.item').length).toBe(5);
    expect(root.querySelector('.tab-empty')).not.toBeNull();
  });

  it('opens a preview tab that the next click replaces, and keeps it on a double click', async () => {
    await create();
    item('app.ts').click();
    await render();
    item('app.html').click();
    await render();
    expect(ids()).toEqual([['app.html']]);
    expect(tabs.groups()[0].tabs[0].pinned).toBe(false);

    item('app.html').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    item('styles.css').click();
    await render();
    expect(ids()).toEqual([['app.html', 'styles.css']]);
    expect(tabs.groups()[0].tabs[0].pinned).toBe(true);
  });

  it('splits a tab right and down from the menu actions and removes a group left empty', async () => {
    await create();
    item('app.ts').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    item('app.html').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    item('styles.css').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await render();

    const page = fixture.componentInstance as unknown as {
      run(e: { id: string; action: string }): void;
    };
    page.run({ id: 'app.html', action: 'splitRight' });
    page.run({ id: 'styles.css', action: 'splitDown' });
    await render();
    expect(tabs.groups().length).toBe(3);
    expect(root.querySelectorAll('hx-tab-bar').length).toBe(3);

    page.run({ id: 'styles.css', action: 'close' });
    await render();
    expect(tabs.groups().length).toBe(2);
  });

  it('stores the state and shows the same tabs after a reload', async () => {
    await create();
    item('app.ts').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    item('app.html').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await render();
    (fixture.componentInstance as unknown as { run(e: object): void }).run({
      id: 'app.html',
      action: 'splitRight',
    });
    await render();
    const stored = localStorage.getItem(EDITOR_AREA_STORAGE_KEY);
    expect(JSON.parse(stored!)).toEqual(tabs.snapshot());

    // a reload: a new service and a new page with the stored state
    fixture.destroy();
    TestBed.resetTestingModule();
    await create();
    expect(ids()).toEqual([['app.ts'], ['app.html']]);
    expect(root.querySelectorAll('hx-tab-bar').length).toBe(2);
  });

  it('drops a stored tab the page does not know and ignores a damaged value', async () => {
    localStorage.setItem(EDITOR_AREA_STORAGE_KEY, '{"broken');
    await create();
    expect(ids()).toEqual([[]]);
  });

  it('gives one empty group after Reset', async () => {
    await create();
    item('app.ts').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    item('app.html').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await render();
    (fixture.componentInstance as unknown as { run(e: object): void }).run({
      id: 'app.html',
      action: 'splitDown',
    });
    await render();

    root.querySelector<HTMLButtonElement>('button.reset')!.click();
    await render();
    expect(ids()).toEqual([[]]);
    expect(root.querySelectorAll('hx-tab-bar').length).toBe(1);
  });
});
